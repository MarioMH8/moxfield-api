import { mkdir, mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { describe, expect, it, onTestFinished } from 'bun:test';

import LoginState from './state';

describe('sessionFromCookies', () => {
	it('reads the per-user refresh cookie and its user id', () => {
		expect(
			LoginState.sessionFromCookies([
				{ name: 'logged_in', value: 'true' },
				{ name: 'refresh_token', value: 'bare' },
				{ name: 'refresh_token_APbWA', value: 'per-user' },
			])
		).toEqual({ refreshToken: 'per-user', userId: 'APbWA' });
	});

	it('prefers the cookie of the expected user when the jar holds two accounts', () => {
		const cookies = [
			{ name: 'refresh_token_OTHER', value: 'other-token' },
			{ name: 'refresh_token_APbWA', value: 'mine' },
		];

		expect(LoginState.sessionFromCookies(cookies, 'APbWA')).toEqual({ refreshToken: 'mine', userId: 'APbWA' });
		expect(LoginState.sessionFromCookies(cookies, 'MISSING')).toBeUndefined();
	});

	it('refuses a jar without the per-user cookie', () => {
		expect(LoginState.sessionFromCookies([{ name: 'refresh_token', value: 'bare' }])).toBeUndefined();
		expect(LoginState.sessionFromCookies([])).toBeUndefined();
	});
});

describe('buildAuthState', () => {
	it('keeps only the fields the client accepts', () => {
		const state = LoginState.buildAuthState({ refreshToken: 'refresh', userId: 'APbWA' }, 'token', 'name');

		expect(state).toMatchObject({
			accessToken: 'token',
			refreshToken: 'refresh',
			userId: 'APbWA',
			username: 'name',
		});
		expect(Number.isNaN(Date.parse(state.capturedAt))).toBe(false);
	});

	it('leaves the optional fields out when they are unknown', () => {
		const state = LoginState.buildAuthState({ refreshToken: 'refresh', userId: 'APbWA' });

		expect(state.accessToken).toBeUndefined();
		expect(state.username).toBeUndefined();
	});
});

describe('writeAuthState', () => {
	it.skipIf(process.platform === 'win32')('writes the session privately and atomically', async () => {
		const directory = await mkdtemp(path.join(tmpdir(), 'moxfield-login-'));
		onTestFinished(async () => {
			await rm(directory, { force: true, recursive: true });
		});
		const file = path.join(directory, 'nested', 'auth.json');

		await LoginState.writeAuthState(
			file,
			LoginState.buildAuthState({ refreshToken: 'refresh', userId: 'APbWA' }, 'token')
		);

		const metadata = await stat(file);
		expect(metadata.mode).toBe(0o10_0600);

		const stored = JSON.parse(await readFile(file, 'utf8')) as {
			accessToken?: string;
			refreshToken?: string;
			userId?: string;
		};
		expect(stored.accessToken).toBe('token');
		expect(stored.refreshToken).toBe('refresh');
		expect(stored.userId).toBe('APbWA');
		expect(await readdir(path.join(directory, 'nested'))).toEqual(['auth.json']);
	});

	it('removes the temporary file when the final rename fails', async () => {
		const directory = await mkdtemp(path.join(tmpdir(), 'moxfield-login-'));
		onTestFinished(async () => {
			await rm(directory, { force: true, recursive: true });
		});
		const file = path.join(directory, 'auth.json');
		await mkdir(file);
		let error: unknown;
		try {
			await LoginState.writeAuthState(
				file,
				LoginState.buildAuthState({ refreshToken: 'refresh', userId: 'APbWA' }, 'token')
			);
		} catch (error_) {
			error = error_;
		}

		expect(error).toBeInstanceOf(Error);
		const entries = await readdir(directory);
		expect(entries.filter(name => name !== 'auth.json')).toEqual([]);
	});
});
