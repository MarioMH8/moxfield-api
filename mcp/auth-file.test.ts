import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { captureError } from '@test/support';
import { afterEach, describe, expect, it } from 'bun:test';

import AuthFile, { AuthFileManager } from './auth-file';

const directories: string[] = [];

afterEach(() => {
	const current = [...directories];
	directories.length = 0;
	for (const directory of current) {
		rmSync(directory, { force: true, recursive: true });
	}
});

function temporaryAuthFile(): string {
	const directory = mkdtempSync(path.join(tmpdir(), 'moxfield-auth-'));
	directories.push(directory);

	return path.join(directory, 'auth.json');
}

describe('MCP auth file paths', () => {
	it('uses XDG on POSIX and APPDATA on Windows', () => {
		expect(AuthFile.defaultPath({ HOME: '/home/player', XDG_CONFIG_HOME: '/config' }, 'linux')).toBe(
			'/config/moxfield-api/auth.json'
		);
		expect(AuthFile.defaultPath({ HOME: '/home/player' }, 'darwin')).toBe(
			'/home/player/.config/moxfield-api/auth.json'
		);
		expect(AuthFile.defaultPath({ APPDATA: String.raw`C:\Users\player\AppData\Roaming` }, 'win32')).toBe(
			String.raw`C:\Users\player\AppData\Roaming\moxfield-api\auth.json`
		);
	});

	it('prefers --auth-file over the environment and the default path', () => {
		expect(AuthFile.resolvePath({ env: { MOXFIELD_AUTH_FILE: '/env/auth.json' }, file: '/flag/auth.json' })).toBe(
			'/flag/auth.json'
		);
		expect(AuthFile.resolvePath({ env: { MOXFIELD_AUTH_FILE: '/env/auth.json' }, platform: 'linux' })).toBe(
			'/env/auth.json'
		);
	});
});

describe('MCP auth file loading and rotation', () => {
	it('treats a missing file as public mode', async () => {
		expect(await AuthFile.load(temporaryAuthFile())).toBeUndefined();
	});

	it('loads a valid session and preserves informative fields', async () => {
		const file = temporaryAuthFile();
		const state = {
			accessToken: 'access',
			capturedAt: '2026-12-16T00:00:00.000Z',
			extra: { keep: true },
			refreshToken: 'refresh',
			userId: 'APbWA',
			username: 'player',
		};
		await Bun.write(file, JSON.stringify(state));

		expect(await AuthFile.load(file)).toEqual(state);
	});

	it('rejects invalid files without printing token values', async () => {
		const base = temporaryAuthFile();
		const cases = [
			'not json',
			'[]',
			JSON.stringify({ refreshToken: 'secret-refresh', userId: '' }),
			JSON.stringify({ refreshToken: 'secret-refresh' }),
			JSON.stringify({ accessToken: 7, refreshToken: 'secret-refresh', userId: 'APbWA' }),
		];
		const files = cases.map((content, index) => {
			const file = `${base}-${String(index)}`;
			writeFileSync(file, content);

			return file;
		});
		const errors = await Promise.all(files.map(file => captureError(() => AuthFile.load(file))));
		for (const [index, error] of errors.entries()) {
			const file = files[index] ?? '';
			expect(error).toBeInstanceOf(Error);
			expect((error as Error).message).toContain(file);
			expect((error as Error).message).not.toContain('secret-refresh');
		}
	});

	it('persists the rotated refresh token atomically and keeps 0600 permissions', async () => {
		const file = temporaryAuthFile();
		const manager = new AuthFileManager(file, {
			capturedAt: '2026-12-16T00:00:00.000Z',
			refreshToken: 'old',
			userId: 'APbWA',
			username: 'player',
		});

		manager.onRefresh('new-refresh');
		const reloaded = await AuthFile.load(file);
		expect(reloaded).toEqual({
			accessToken: undefined,
			capturedAt: '2026-12-16T00:00:00.000Z',
			refreshToken: 'new-refresh',
			userId: 'APbWA',
			username: 'player',
		});
		expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({ refreshToken: 'new-refresh' });
		if (process.platform !== 'win32') {
			expect(statSync(file).mode.toString(8).endsWith('600')).toBe(true);
		}
	});

	it('builds MoxfieldAuthOptions whose onRefresh persists the rotated token', async () => {
		const file = temporaryAuthFile();
		const auth = new AuthFileManager(file, {
			accessToken: 'access',
			refreshToken: 'old',
			userId: 'APbWA',
		}).toMoxfieldAuthOptions();

		expect(auth.refreshToken).toBe('old');
		expect(auth.accessToken).toBe('access');
		auth.onRefresh?.('new');
		const reloaded = await AuthFile.load(file);
		expect(reloaded?.refreshToken).toBe('new');
	});
});
