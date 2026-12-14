#!/usr/bin/env node
/* eslint-disable no-console -- the CLI reports to the terminal */
import { spawn } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import type { Page } from 'playwright-core';

import { HELP, parseLoginArguments } from './arguments';
import { parseDevtoolsPort, resolveBrowser } from './browser';
import { defaultAuthPath, defaultProfilePath } from './paths';
import type { AuthState } from './state';
import { buildAuthState, sessionFromCookies, writeAuthState } from './state';

const MOXFIELD_ORIGIN = 'https://moxfield.com';
const SIGNIN_URL = `${MOXFIELD_ORIGIN}/account/signin`;
const PROTECTED_URL = `${MOXFIELD_ORIGIN}/collection`;
const SESSION_CHECK_MS = 5000;
const SIGNIN_ENDPOINT = '/v2/account/token';
const DEVTOOLS_FILE = 'DevToolsActivePort';
const POLL_MS = 100;

interface SignInPayload {
	access_token?: unknown;
	user_id?: unknown;
	user_name?: unknown;
}

async function delay(ms: number): Promise<void> {
	return new Promise(resolve => {
		setTimeout(resolve, ms);
	});
}

async function waitForDevtoolsPort(profile: string, timeoutMs: number): Promise<number> {
	const deadline = Date.now() + timeoutMs;

	/* eslint-disable no-await-in-loop -- the poll is sequential on purpose */
	while (Date.now() < deadline) {
		try {
			const content = await readFile(path.join(profile, DEVTOOLS_FILE), 'utf8');
			const port = parseDevtoolsPort(content);
			if (port !== undefined) {
				return port;
			}
		} catch {
			// the browser has not written the file yet
		}

		await delay(POLL_MS);
	}
	/* eslint-enable no-await-in-loop */

	throw new Error('the browser did not expose its DevTools endpoint');
}

async function loadChromium(): Promise<typeof import('playwright-core').chromium> {
	try {
		const { chromium } = await import('playwright-core');

		return chromium;
	} catch {
		throw new Error('playwright-core is required for the login helper: npm install --save-dev playwright-core');
	}
}

/**
 * The browser profile can hold a cookie the library already rotated, which would
 * store a session that no longer works. A protected route answers with a
 * client-side redirect to the sign-in page when the session is dead, so the
 * helper checks that before reusing anything.
 */
async function isStoredSessionStale(page: Page): Promise<boolean> {
	await page.goto(PROTECTED_URL, { waitUntil: 'domcontentloaded' });
	try {
		await page.waitForURL(url => url.pathname.startsWith('/account/'), { timeout: SESSION_CHECK_MS });

		return true;
	} catch {
		return false;
	}
}

async function login(options: { browser?: string | undefined; fresh: boolean; timeoutMs: number }): Promise<AuthState> {
	const executable = await resolveBrowser(options.browser);
	const profile = defaultProfilePath();
	const chromium = await loadChromium();

	// A stale file from a previous run would hand us a dead port.
	await rm(path.join(profile, DEVTOOLS_FILE), { force: true });

	const child = spawn(
		executable,
		[
			'--remote-debugging-port=0',
			`--user-data-dir=${profile}`,
			'--no-first-run',
			'--no-default-browser-check',
			'about:blank',
		],
		{ stdio: 'ignore' }
	);

	try {
		const port = await waitForDevtoolsPort(profile, options.timeoutMs);
		const browser = await chromium.connectOverCDP(`http://127.0.0.1:${String(port)}`);
		const context = browser.contexts()[0] ?? (await browser.newContext());

		try {
			if (options.fresh) {
				// A stale cookie would be reused silently, so the caller can drop it.
				await context.clearCookies();
			}

			const existing = sessionFromCookies(await context.cookies(MOXFIELD_ORIGIN));
			const page = context.pages()[0] ?? (await context.newPage());

			if (existing !== undefined && !(await isStoredSessionStale(page))) {
				const session = sessionFromCookies(await context.cookies(MOXFIELD_ORIGIN)) ?? existing;
				console.log('Reusing the session stored in the browser profile.');

				return buildAuthState(session);
			}

			if (existing !== undefined) {
				console.log('The stored session is no longer valid; sign in again.');
			}

			await page.goto(SIGNIN_URL);
			console.log('Sign in and solve the Turnstile in the browser window. Waiting…');

			let response;
			try {
				response = await page.waitForResponse(
					candidate => candidate.url().includes(SIGNIN_ENDPOINT) && candidate.request().method() === 'POST',
					{ timeout: options.timeoutMs }
				);
			} catch {
				throw new Error(
					`timed out after ${String(Math.round(options.timeoutMs / 1000))}s waiting for the sign-in`
				);
			}

			if (response.status() !== 200) {
				throw new Error(`the sign-in failed with HTTP ${String(response.status())}`);
			}

			const payload = (await response.json()) as SignInPayload;
			const session = sessionFromCookies(await context.cookies(MOXFIELD_ORIGIN));
			if (session === undefined) {
				throw new Error('the sign-in response carried no refresh cookie');
			}

			return buildAuthState(
				session,
				typeof payload.access_token === 'string' ? payload.access_token : undefined,
				typeof payload.user_name === 'string' ? payload.user_name : undefined
			);
		} finally {
			await browser.close();
		}
	} finally {
		if (child.exitCode === null) {
			child.kill('SIGTERM');
		}
	}
}

function report(path: string, state: AuthState): void {
	console.log(`Saved the session for ${state.userId} to ${path}`);
	console.log('Keep it out of source control and pass the parsed JSON as `auth`.');
	console.log('Store the value reported by `onRefresh`: Moxfield rotates the refresh cookie.');
}

async function main(argv: readonly string[]): Promise<number> {
	const parsed = parseLoginArguments(argv);
	if (parsed.help) {
		console.log(HELP);

		return 0;
	}

	const path = parsed.out ?? defaultAuthPath();
	const state = await login({ browser: parsed.browser, fresh: parsed.fresh, timeoutMs: parsed.timeoutMs });
	await writeAuthState(path, state);
	report(path, state);

	return 0;
}

try {
	process.exitCode = await main(process.argv.slice(2));
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}
