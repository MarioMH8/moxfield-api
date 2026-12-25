import type { RequestAuthenticator } from '../auth/auth.type';

type JsonReviver = (key: string, value: unknown) => unknown;

interface MoxfieldFetcherOptions {
	/**
	 *Session that provides the authentication headers and renews them on `401`.
	 */
	authenticator?: RequestAuthenticator | undefined;
	/**
	 * Extra default request headers merged over the browser defaults. Caller
	 * headers on a single request still win.
	 */
	headers?: Record<string, string> | undefined;
	/**
	 *Runs inside `JSON.parse`; the default reader uses it to rebuild `Date` fields.
	 */
	reviver?: JsonReviver | undefined;
}

export type { JsonReviver, MoxfieldFetcherOptions };
