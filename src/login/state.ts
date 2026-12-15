import { randomUUID } from 'node:crypto';
import { chmod, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Cookie } from 'playwright-core';

const REFRESH_COOKIE_PREFIX = 'refresh_token_';

interface AuthState {
	accessToken?: string | undefined;
	capturedAt: string;
	refreshToken: string;
	userId: string;
	username?: string | undefined;
}

type StoredCookie = Pick<Cookie, 'name' | 'value'>;

/**
 * Reads, builds and persists the auth file the login helper writes.
 */
class LoginState {
	/**
	 * Builds the file the helper writes. `refreshToken` and `userId` are exactly
	 * what `MoxfieldAuthOptions` needs; the remaining fields are informative and
	 * ignored when the JSON is passed as `auth`.
	 */
	static buildAuthState(
		session: { refreshToken: string; userId: string },
		accessToken?: string,
		username?: string
	): AuthState {
		return {
			accessToken,
			capturedAt: new Date().toISOString(),
			refreshToken: session.refreshToken,
			userId: session.userId,
			username,
		};
	}

	/**
	 * Finds the session in a cookie jar. Moxfield stores the refresh token twice:
	 * under `refresh_token` and under `refresh_token_<user_id>`, and only the second
	 * one tells which user it belongs to.
	 *
	 * When `expectedUserId` is given (the sign-in response knows it, and so does the
	 * state file), only that user's cookie is accepted: a jar with two accounts must
	 * never hand one user's token to the other.
	 */
	static sessionFromCookies(
		cookies: readonly StoredCookie[],
		expectedUserId?: string
	): undefined | { refreshToken: string; userId: string } {
		const perUser = this.refreshCookies(cookies);
		const cookie =
			expectedUserId === undefined
				? perUser[0]
				: perUser.find(candidate => candidate.name === `${REFRESH_COOKIE_PREFIX}${expectedUserId}`);

		if (cookie === undefined) {
			return undefined;
		}

		return {
			refreshToken: cookie.value,
			userId: cookie.name.slice(REFRESH_COOKIE_PREFIX.length),
		};
	}

	/**
	 * Writes the session atomically and privately: a uniquely named temporary file
	 * created with mode `0600` is renamed over the target, so a reader never sees
	 * half a file and a pre-existing symlink cannot be followed.
	 */
	static async writeAuthState(file: string, state: AuthState): Promise<void> {
		await mkdir(path.dirname(file), { mode: 0o700, recursive: true });
		const temporary = `${file}.${randomUUID()}.tmp`;

		try {
			await writeFile(temporary, `${JSON.stringify(state, undefined, 2)}\n`, { flag: 'wx', mode: 0o600 });
			await chmod(temporary, 0o600);
			await rename(temporary, file);
		} catch (error) {
			await rm(temporary, { force: true });
			throw error;
		}
	}

	private static refreshCookies(cookies: readonly StoredCookie[]): StoredCookie[] {
		return cookies.filter(
			cookie => cookie.name.startsWith(REFRESH_COOKIE_PREFIX) && cookie.name.length > REFRESH_COOKIE_PREFIX.length
		);
	}
}

export type { AuthState };
export default LoginState;
