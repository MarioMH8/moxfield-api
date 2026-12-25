import { randomUUID } from 'node:crypto';
import { chmodSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import type { MoxfieldAuthOptions } from '@lib/moxfield-api';

type AuthEnvironment = Record<string, string | undefined>;

interface AuthFileOptions {
	env?: AuthEnvironment | undefined;
	file?: string | undefined;
	platform?: NodeJS.Platform | undefined;
}

interface AuthFileState {
	[key: string]: unknown;
	accessToken?: string | undefined;
	capturedAt?: string | undefined;
	refreshToken: string;
	userId: string;
	username?: string | undefined;
}

const AUTH_FILE_NAME = 'auth.json';
const AUTH_DIRECTORY = 'moxfield-api';

/**
 * Reads, validates and atomically persists the MCP auth session file.
 */
class AuthFile {
	static defaultPath(env: AuthEnvironment, platform: NodeJS.Platform): string {
		const home = env['HOME'] ?? homedir();
		if (platform === 'win32') {
			const windows = path.win32;
			const roaming = env['APPDATA'] ?? windows.join(home, 'AppData', 'Roaming');

			return windows.join(roaming, AUTH_DIRECTORY, AUTH_FILE_NAME);
		}

		const configHome = env['XDG_CONFIG_HOME'] ?? path.join(home, '.config');

		return path.join(configHome, AUTH_DIRECTORY, AUTH_FILE_NAME);
	}

	static async load(file: string): Promise<AuthFileState | undefined> {
		let json: string;
		try {
			json = await readFile(file, 'utf8');
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code;
			if (code === 'ENOENT') {
				return undefined;
			}
			throw new Error(`Could not read the Moxfield auth file ${file}: ${(error as Error).message}`);
		}

		return this.parse(json, file);
	}

	static parse(json: string, file: string): AuthFileState {
		let parsed: unknown;
		try {
			parsed = JSON.parse(json);
		} catch {
			throw new Error(`Moxfield auth file ${file} is not valid JSON`);
		}

		if (!this.isObject(parsed)) {
			throw new TypeError(`Moxfield auth file ${file} must be a JSON object`);
		}
		if (!this.isNonEmptyString(parsed['refreshToken'])) {
			throw new Error(`Moxfield auth file ${file} is missing a non-empty refreshToken`);
		}
		if (!this.isNonEmptyString(parsed['userId'])) {
			throw new Error(`Moxfield auth file ${file} is missing a non-empty userId`);
		}
		const accessToken = parsed['accessToken'];
		if (accessToken !== undefined && typeof accessToken !== 'string') {
			throw new Error(`Moxfield auth file ${file} has a non-string accessToken`);
		}
		const optionalString = (key: 'capturedAt' | 'username'): string | undefined => {
			const value = parsed[key];

			return typeof value === 'string' ? value : undefined;
		};

		return {
			...parsed,
			accessToken,
			capturedAt: optionalString('capturedAt'),
			refreshToken: parsed['refreshToken'],
			userId: parsed['userId'],
			username: optionalString('username'),
		};
	}

	static resolvePath(options: AuthFileOptions = {}): string {
		const explicit = options.file?.trim();
		if (explicit !== undefined && explicit !== '') {
			return explicit;
		}
		const env = options.env ?? process.env;
		const configured = env['MOXFIELD_AUTH_FILE']?.trim();
		if (configured !== undefined && configured !== '') {
			return configured;
		}

		return this.defaultPath(env, options.platform ?? process.platform);
	}

	/**
	 * Writes the session atomically and privately: a uniquely named temporary
	 * file created with mode `0600` is renamed over the target, so a reader
	 * never sees a half-written file and a pre-existing symlink cannot be
	 * followed. It is synchronous because `MoxfieldAuthOptions.onRefresh` is
	 * synchronous and the rotated token must be on disk before the request
	 * continues.
	 */
	static write(file: string, state: AuthFileState): void {
		mkdirSync(path.dirname(file), { mode: 0o700, recursive: true });
		const temporary = `${file}.${randomUUID()}.tmp`;

		try {
			writeFileSync(temporary, `${JSON.stringify(state, undefined, 2)}\n`, { flag: 'wx', mode: 0o600 });
			chmodSync(temporary, 0o600);
			renameSync(temporary, file);
		} catch (error) {
			rmSync(temporary, { force: true });
			throw error;
		}
	}

	private static isNonEmptyString(value: unknown): value is string {
		return typeof value === 'string' && value.trim() !== '';
	}

	private static isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}
}

/**
 * Holds the in-memory session state and reports the rotated refresh token to
 * `this.write` synchronously, as required by `MoxfieldAuthOptions.onRefresh`.
 */
class AuthFileManager {
	private state: AuthFileState;

	constructor(
		private readonly file: string,
		initial: AuthFileState
	) {
		this.state = initial;
	}

	get auth(): AuthFileState {
		return this.state;
	}

	onRefresh(refreshToken: string): void {
		const next = { ...this.state, refreshToken };
		AuthFile.write(this.file, next);
		this.state = next;
	}

	toMoxfieldAuthOptions(): MoxfieldAuthOptions {
		return {
			...(this.state.accessToken !== undefined && { accessToken: this.state.accessToken }),
			onRefresh: refreshToken => {
				this.onRefresh(refreshToken);
			},
			refreshToken: this.state.refreshToken,
			userId: this.state.userId,
		};
	}
}

export default AuthFile;
export { AuthFileManager };
export type { AuthEnvironment, AuthFileOptions, AuthFileState };
