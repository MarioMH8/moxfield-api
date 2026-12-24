import type { MoxfieldAuthOptions } from './auth/auth.type';
import type { FetcherType } from './fetcher';

interface MoxfieldThrottleOptions {
	maxConcurrency?: number | undefined;
	minIntervalMs?: number | undefined;
}

interface MoxfieldApiOptions {
	/**
	 * Session captured from a browser sign-in. Without it every request is
	 * anonymous and the endpoints that need an account answer `401`.
	 */
	auth?: MoxfieldAuthOptions;
	/**
	 * Base transport used for every request. Defaults to the global `fetch`.
	 *
	 * Provide a transport that passes Cloudflare (for example a `node-tls-client`
	 * session or a curl subprocess) when the library runs outside a browser,
	 * where the default `fetch` is rejected with `403 text/html`.
	 */
	fetcher?: FetcherType;
	/**
	 * Extra default request headers merged over the browser defaults.
	 */
	headers?: Record<string, string>;
	/**
	 * Optional client-side rate limit applied to every request of this API
	 * instance, including session startup and refresh. Omit to disable.
	 */
	throttle?: MoxfieldThrottleOptions;
}

export type { MoxfieldApiOptions, MoxfieldThrottleOptions };
