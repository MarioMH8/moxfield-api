import type { RequestAuthenticator } from '../auth/auth.type';

type JsonReviver = (key: string, value: unknown) => unknown;

interface MoxfieldFetcherOptions {
	/**
	 *Session that provides the authentication headers and renews them on `401`.
	 */
	authenticator?: RequestAuthenticator | undefined;
	/**
	 *Runs inside `JSON.parse`; the default reader uses it to rebuild `Date` fields.
	 */
	reviver?: JsonReviver | undefined;
}

export type { JsonReviver, MoxfieldFetcherOptions };
