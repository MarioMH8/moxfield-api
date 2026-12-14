import { chmod, mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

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
 * Finds the session in a cookie jar. Moxfield stores the refresh token twice:
 * under `refresh_token` and under `refresh_token_<user_id>`, and only the
 * second one tells which user it belongs to.
 */
function sessionFromCookies(cookies: readonly StoredCookie[]): undefined | { refreshToken: string; userId: string } {
	const perUser = cookies.find(
		cookie => cookie.name.startsWith(REFRESH_COOKIE_PREFIX) && cookie.name.length > REFRESH_COOKIE_PREFIX.length
	);

	if (perUser === undefined) {
		return undefined;
	}

	return {
		refreshToken: perUser.value,
		userId: perUser.name.slice(REFRESH_COOKIE_PREFIX.length),
	};
}

/**
 * Builds the file the helper writes. The shape is a subset of
 * `MoxfieldAuthOptions`, so reading the JSON and passing it as `auth` works
 * without mapping fields.
 */
function buildAuthState(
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
 * Writes the session atomically and privately: a temporary file with mode `0600`
 * renamed over the target, so a reader never sees half a file and the token is
 * never world-readable.
 */
async function writeAuthState(file: string, state: AuthState): Promise<void> {
	await mkdir(path.dirname(file), { mode: 0o700, recursive: true });
	const temporary = `${file}.${String(process.pid)}.tmp`;
	await writeFile(temporary, `${JSON.stringify(state, undefined, 2)}\n`, { mode: 0o600 });
	await chmod(temporary, 0o600);
	await rename(temporary, file);
}

export type { AuthState };
export { buildAuthState, REFRESH_COOKIE_PREFIX, sessionFromCookies, writeAuthState };
