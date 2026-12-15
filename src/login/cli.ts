#!/usr/bin/env node
/* eslint-disable no-console -- the CLI reports to the terminal */
import type { ChildProcess } from 'node:child_process';
import { spawn } from 'node:child_process';
import { chmod, mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import type { Page } from 'playwright-core';

import API_BASE_URL from '../api/base-url';
import Timer from '../timer';
import LoginArgumentsParser, { HELP } from './arguments';
import BrowserLocator from './browser';
import LoginPaths from './paths';
import type { AuthState } from './state';
import LoginState from './state';

const MOXFIELD_ORIGIN = 'https://moxfield.com';
const API_ORIGIN = API_BASE_URL;
/*
 * Moxfield sets the refresh cookies on `.moxfield.com`, but ask for both origins
 * so the helper also works if they move them to the API host.
 */
const COOKIE_ORIGINS = [MOXFIELD_ORIGIN, API_ORIGIN];
const SESSION_COOKIE_NAMES = /^(?:logged_in|refresh_token.*)$/;
const SIGNIN_URL = `${MOXFIELD_ORIGIN}/account/signin`;
const PROTECTED_URL = `${MOXFIELD_ORIGIN}/collection`;
const SIGNIN_ENDPOINT = '/v2/account/token';
const DEVTOOLS_FILE = 'DevToolsActivePort';
const POLL_MS = 100;
const STARTUP_TIMEOUT_MS = 30_000;
const SESSION_CHECK_MS = 10_000;
const EXIT_TIMEOUT_MS = 5000;
const STDERR_TAIL_LENGTH = 500;

interface LoginOptions {
	browser?: string | undefined;
	fresh: boolean;
	out: string;
	timeoutMs: number;
}

interface SignInPayload {
	access_token?: unknown;
	user_id?: unknown;
	user_name?: unknown;
}

interface StoredSession {
	refreshToken: string;
	userId: string;
}

class LoginCli {
	static async main(argv: readonly string[]): Promise<number> {
		const parsed = LoginArgumentsParser.parse(argv);
		if (parsed.help) {
			console.log(HELP);

			return 0;
		}

		const file = parsed.out ?? LoginPaths.auth();
		const state = await this.login({
			browser: parsed.browser,
			fresh: parsed.fresh,
			out: file,
			timeoutMs: parsed.timeoutMs,
		});
		await LoginState.writeAuthState(file, state);
		this.report(file, state);

		return 0;
	}

	/**
	 * A browser profile can hold a cookie the library already rotated, and a dead
	 * session must never be written over a live file. A protected route redirects to
	 * the sign-in page when the session is gone, so that is the signal; anything
	 * unclear counts as stale and costs a sign-in instead of a wrong file.
	 */
	private static async isStoredSessionStale(page: Page): Promise<boolean> {
		try {
			await page.goto(PROTECTED_URL, { waitUntil: 'domcontentloaded' });
		} catch {
			return true;
		}

		try {
			await page.waitForURL(url => url.pathname.startsWith('/account/'), { timeout: SESSION_CHECK_MS });

			return true;
		} catch {
			return false;
		}
	}

	private static async loadChromium(): Promise<typeof import('playwright-core').chromium> {
		try {
			const { chromium } = await import('playwright-core');

			return chromium;
		} catch {
			throw new Error('playwright-core is required for the login helper: npm install --save-dev playwright-core');
		}
	}

	private static async login(options: LoginOptions): Promise<AuthState> {
		const executable = await BrowserLocator.resolve(options.browser);
		const profile = LoginPaths.profile();
		await mkdir(profile, { mode: 0o700, recursive: true });
		await chmod(profile, 0o700);
		const chromium = await this.loadChromium();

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
			{ stdio: ['ignore', 'ignore', 'pipe'] }
		);

		let spawnError: Error | undefined;
		child.once('error', error => {
			spawnError = error;
		});

		let stderr = '';
		child.stderr.on('data', (chunk: string | Uint8Array) => {
			stderr = `${stderr}${String(chunk)}`.slice(-STDERR_TAIL_LENGTH).trim();
		});

		const stopOnSignal = (): void => {
			child.kill('SIGTERM');
		};
		process.once('SIGINT', stopOnSignal);
		process.once('SIGTERM', stopOnSignal);

		try {
			let port: number;
			try {
				port = await this.waitForDevtoolsPort(profile, STARTUP_TIMEOUT_MS);
			} catch (error) {
				if (spawnError !== undefined) {
					throw spawnError;
				}
				throw new Error(`${(error as Error).message}${stderr === '' ? '' : `: ${stderr}`}`);
			}

			const browser = await chromium.connectOverCDP(`http://127.0.0.1:${String(port)}`);
			const context = browser.contexts()[0];
			if (context === undefined) {
				await browser.close();
				throw new Error('the browser exposed no reusable profile; refusing to use a throwaway one');
			}

			try {
				if (options.fresh) {
					// A stale cookie would be reused silently, so the caller can drop it.
					await context.clearCookies();
				}

				const page = context.pages()[0] ?? (await context.newPage());

				const stored = await this.storedSession(options.out);
				const existing = LoginState.sessionFromCookies(await context.cookies(COOKIE_ORIGINS), stored?.userId);

				/*
				 * When the file and the profile disagree, one of them is a rotated copy the
				 * runtime already replaced. Only a sign-in can tell which one is live.
				 */
				const isDisagrees =
					stored !== undefined && existing !== undefined && stored.refreshToken !== existing.refreshToken;

				if (isDisagrees) {
					console.log('The session file and the browser profile disagree; sign in again.');
				} else if (existing !== undefined && !(await this.isStoredSessionStale(page))) {
					const session =
						LoginState.sessionFromCookies(await context.cookies(COOKIE_ORIGINS), stored?.userId) ??
						existing;
					console.log('Reusing the session stored in the browser profile.');

					return LoginState.buildAuthState(session);
				}

				if (existing !== undefined && !isDisagrees) {
					console.log('The stored session is no longer valid; sign in again.');
				}

				// Drop the dead session cookies but keep the Cloudflare clearance.
				await context.clearCookies({ name: SESSION_COOKIE_NAMES });
				await page.goto(SIGNIN_URL);
				console.log('Sign in and solve the Turnstile in the browser window. Waiting…');

				let response;
				try {
					response = await page.waitForResponse(
						candidate =>
							candidate.url().includes(SIGNIN_ENDPOINT) && candidate.request().method() === 'POST',
						{ timeout: options.timeoutMs }
					);
				} catch (error) {
					if ((error as Error).message.includes('closed')) {
						throw new Error('the browser was closed before the sign-in completed');
					}
					throw new Error(
						`timed out after ${String(Math.round(options.timeoutMs / 1000))}s waiting for the sign-in`
					);
				}

				if (response.status() !== 200) {
					throw new Error(`the sign-in failed with HTTP ${String(response.status())}`);
				}

				const payload = (await response.json()) as SignInPayload;
				const expectedUserId = typeof payload.user_id === 'string' ? payload.user_id : undefined;
				const session = LoginState.sessionFromCookies(await context.cookies(COOKIE_ORIGINS), expectedUserId);
				if (session === undefined) {
					throw new Error('the sign-in response carried no refresh cookie for the signed-in user');
				}

				return LoginState.buildAuthState(
					session,
					typeof payload.access_token === 'string' ? payload.access_token : undefined,
					typeof payload.user_name === 'string' ? payload.user_name : undefined
				);
			} finally {
				await browser.close();
			}
		} finally {
			process.off('SIGINT', stopOnSignal);
			process.off('SIGTERM', stopOnSignal);
			if (child.exitCode === null) {
				child.kill('SIGTERM');
				await this.waitForExit(child);
			}
		}
	}

	private static report(file: string, state: AuthState): void {
		console.log(`Saved the session for ${state.userId} to ${file}`);
		console.log('Keep it out of source control and pass the parsed JSON as `auth`.');
		console.log('Store the value reported by `onRefresh`: Moxfield rotates the refresh cookie.');
	}

	/**
	 * Reads the state already written, so a stale profile never replaces a live file.
	 */
	private static async storedSession(file: string): Promise<StoredSession | undefined> {
		try {
			const parsed = JSON.parse(await readFile(file, 'utf8')) as { refreshToken?: unknown; userId?: unknown };

			return typeof parsed.refreshToken === 'string' && typeof parsed.userId === 'string'
				? { refreshToken: parsed.refreshToken, userId: parsed.userId }
				: undefined;
		} catch {
			return undefined;
		}
	}

	private static async waitForDevtoolsPort(profile: string, timeoutMs: number): Promise<number> {
		const deadline = Date.now() + timeoutMs;

		/* eslint-disable no-await-in-loop -- one poll per iteration on purpose */
		while (Date.now() < deadline) {
			try {
				const port = BrowserLocator.parseDevtoolsPort(
					await readFile(path.join(profile, DEVTOOLS_FILE), 'utf8')
				);
				if (port !== undefined) {
					return port;
				}
			} catch {
				// the browser has not written the file yet
			}

			await Timer.wait(POLL_MS);
		}
		/* eslint-enable no-await-in-loop */

		throw new Error('the browser did not expose its DevTools endpoint');
	}

	private static async waitForExit(child: ChildProcess, timeoutMs = EXIT_TIMEOUT_MS): Promise<void> {
		if (child.exitCode !== null) {
			return;
		}

		const exited = new Promise<boolean>(resolve => {
			child.once('exit', () => {
				resolve(true);
			});
		});
		const timeout = new Promise<boolean>(resolve => {
			setTimeout(() => {
				resolve(false);
			}, timeoutMs);
		});

		const isFinished = await Promise.race([exited, timeout]);
		if (!isFinished) {
			child.kill('SIGKILL');
		}
	}
}

try {
	process.exitCode = await LoginCli.main(process.argv.slice(2));
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}
