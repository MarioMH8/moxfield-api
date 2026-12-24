import API_BASE_URL from '../api/base-url';
import {
	CloudflareBlockedError,
	MoxfieldError,
	RateLimitedMoxfieldError,
	UnauthenticatedMoxfieldError,
} from '../error';
import type { FetcherType } from '../fetcher';
import { browserHeaders, mergeHeaderRecords } from '../fetcher/browser-headers';
import { cloudflareBlockedMessage, isCloudflareBlock } from '../fetcher/cloudflare';
import type { MoxfieldAuthOptions, RequestAuthenticator, SessionStarter } from './auth.type';

/**
 * Renew before the bearer token expires instead of waiting for the first `401`.
 */
const EXPIRATION_MARGIN_MS = 30_000;

const REFRESH_URL = `${API_BASE_URL}/v1/account/token/refresh`;

/**
 * Bootstrap of the whole account context. It authenticates with the refresh
 * cookie, like the renewal, but it answers the profile, the follows, the wish
 * list and the Commander card lists in the same payload.
 */
const STARTUP_URL = `${API_BASE_URL}/v1/startup/authenticated`;

const STARTUP_BODY = { ignoreCookie: false, isAppLogin: false };

interface RefreshPayload {
	access_token?: unknown;
	expiration?: unknown;
}

interface StartupPayload {
	access_token?: unknown;
	expiration?: unknown;
	refresh_token?: unknown;
}

/**
 * Holds the credentials of one Moxfield session and turns them into the headers
 * every request needs. With a refresh token it renews itself, sharing a single
 * in-flight request between concurrent callers, and reports the rotated token
 * through `onRefresh` so the caller can persist it.
 */
export default class MoxfieldSession implements RequestAuthenticator, SessionStarter {
	private accessToken: string | undefined;
	private readonly defaultHeaders: Record<string, string>;
	private expiration: number | undefined;
	private refreshToken: string | undefined;
	private refreshing: Promise<void> | undefined;

	constructor(
		private readonly fetcher: FetcherType,
		private readonly options: MoxfieldAuthOptions,
		headers?: Record<string, string>
	) {
		this.accessToken = options.accessToken;
		this.refreshToken = options.refreshToken;
		this.expiration = options.expiration?.getTime();
		this.defaultHeaders = mergeHeaderRecords(browserHeaders(), headers);
	}

	get canRefresh(): boolean {
		return this.refreshToken !== undefined;
	}

	get userId(): string {
		return this.options.userId;
	}

	/**
	 * Value of the cookie called `name` in one `Set-Cookie` header. A header may
	 * carry several cookies joined by commas, so every pair is checked.
	 */
	private static cookieValue(header: string, name: string): string | undefined {
		for (const part of header.split(',')) {
			const pair = part.split(';', 1).at(0)?.trim() ?? '';
			const separator = pair.indexOf('=');
			if (separator === -1) {
				continue;
			}

			if (pair.slice(0, separator).trim() === name) {
				const value = pair.slice(separator + 1).trim();

				return value === '' ? undefined : value;
			}
		}

		return undefined;
	}

	/**
	 * Timestamp of a token expiration. The JSON carries an ISO string, but the
	 * startup answer reaches the session after the reader rebuilt its dates, so a
	 * `Date` is accepted too.
	 */
	private static expirationOf(value: unknown): number | undefined {
		const expiration =
			value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : NaN;

		return Number.isNaN(expiration) ? undefined : expiration;
	}

	private static refreshCookie(userId: string, refreshToken: string): string {
		return `refresh_token=${refreshToken}; refresh_token_${userId}=${refreshToken}`;
	}

	/**
	 * Reads the rotated refresh token from the `Set-Cookie` headers. Moxfield rotates
	 * it on some refreshes and keeps the previous value valid for a short grace
	 * window, so a refresh that returns no cookie means the stored one is still good.
	 */
	private static rotatedRefreshToken(headers: Headers, userId: string): string | undefined {
		const cookies =
			typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie') ?? ''];

		for (const name of [`refresh_token_${userId}`, 'refresh_token']) {
			for (const header of cookies) {
				const value = this.cookieValue(header, name);
				if (value !== undefined) {
					return value;
				}
			}
		}

		return undefined;
	}

	async headers(): Promise<Record<string, string>> {
		if (this.expiring()) {
			await this.refresh();
		}

		if (this.accessToken === undefined) {
			return {};
		}

		return { authorization: `Bearer ${this.accessToken}`, 'x-session-user': this.options.userId };
	}

	async refresh(): Promise<void> {
		if (this.refreshing !== undefined) {
			return this.refreshing;
		}

		const refresh = this.runRefresh();
		this.refreshing = refresh;
		try {
			await refresh;
		} finally {
			this.refreshing = undefined;
		}
	}

	/**
	 * Starts the account context from the refresh cookie: the same credential a
	 * renewal uses, but the answer carries the whole context and a fresh bearer
	 * token. The session adopts that token and the rotated refresh cookie, so
	 * `onRefresh` receives it; the caller only validates and reads the payload.
	 */
	async startup(): Promise<unknown> {
		const refreshToken = this.refreshToken;
		if (refreshToken === undefined) {
			throw new UnauthenticatedMoxfieldError('the session holds no refresh token to start with');
		}

		const response = await this.send(STARTUP_URL, {
			body: JSON.stringify(STARTUP_BODY),
			headers: {
				...this.defaultHeaders,
				'Content-Type': 'application/json',
				cookie: MoxfieldSession.refreshCookie(this.options.userId, refreshToken),
			},
			method: 'POST',
		});

		const payload: unknown = await response.json();
		this.acceptStartup(payload);

		return payload;
	}

	/**
	 * Adopts the credentials a startup answer carries, which sit under
	 * `refresh`: the bearer token, its expiration and the rotated cookie.
	 */
	private acceptStartup(payload: unknown): void {
		const envelope = typeof payload === 'object' && payload !== null ? (payload as { refresh?: unknown }) : {};
		const refresh =
			typeof envelope.refresh === 'object' && envelope.refresh !== null
				? (envelope.refresh as StartupPayload)
				: {};

		this.adopt(refresh);
		this.rotate(refresh.refresh_token);
	}

	/**
	 * Stores the bearer token and its expiration, or throws when the answer
	 * carried no token.
	 */
	private adopt(payload: RefreshPayload): void {
		const accessToken = payload.access_token;
		if (typeof accessToken !== 'string') {
			throw new UnauthenticatedMoxfieldError('the response carried no access token');
		}

		this.accessToken = accessToken;
		const expiration = MoxfieldSession.expirationOf(payload.expiration);
		this.expiration = expiration;
	}

	/**
	 * A session without a bearer token, or one past its margin, has to renew first.
	 */
	private expiring(): boolean {
		if (!this.canRefresh) {
			return false;
		}
		if (this.accessToken === undefined) {
			return true;
		}

		return this.expiration !== undefined && this.expiration - Date.now() <= EXPIRATION_MARGIN_MS;
	}

	/**
	 * Stores a rotated refresh token and reports it, so the caller can persist
	 * it. A missing or unchanged value leaves the stored one alone: Moxfield
	 * keeps the previous cookie valid during a short grace window.
	 */
	private rotate(candidate: unknown): void {
		if (typeof candidate !== 'string' || candidate === '' || candidate === this.refreshToken) {
			return;
		}

		this.refreshToken = candidate;
		this.options.onRefresh?.(candidate);
	}

	private async runRefresh(): Promise<void> {
		const refreshToken = this.refreshToken;
		if (refreshToken === undefined) {
			throw new UnauthenticatedMoxfieldError('the session has no refresh token');
		}

		const response = await this.send(REFRESH_URL, {
			body: JSON.stringify({ isAppLogin: false, userId: this.options.userId }),
			headers: {
				...this.defaultHeaders,
				'Content-Type': 'application/json',
				cookie: MoxfieldSession.refreshCookie(this.options.userId, refreshToken),
			},
			method: 'POST',
		});

		const payload = (await response.json()) as RefreshPayload;
		this.adopt(payload);
		this.rotate(MoxfieldSession.rotatedRefreshToken(response.headers, this.options.userId));
	}

	/**
	 * Sends a credential request and maps an unsuccessful answer to the
	 * library's typed errors: a rate limit, a server error, or a rejected
	 * session. A renewal and a startup fail through the same path.
	 */
	private async send(url: string, init: RequestInit): Promise<Response> {
		const response = await this.fetcher(url, init);
		if (response.ok) {
			return response;
		}
		const body = await response.text();
		const contentType = response.headers.get('content-type');
		if (isCloudflareBlock(response.status, contentType, body)) {
			throw new CloudflareBlockedError(
				cloudflareBlockedMessage(contentType, body),
				response.headers.get('cf-ray') ?? undefined
			);
		}
		const message = `Moxfield rejected the session with ${String(response.status)} ${response.statusText}`.trim();
		if (response.status === 429) {
			const retryAfterHeader = response.headers.get('Retry-After');
			const retryAfter = retryAfterHeader === null ? undefined : Number.parseInt(retryAfterHeader, 10);
			throw new RateLimitedMoxfieldError(retryAfter);
		}

		throw response.status >= 500
			? new MoxfieldError(response.status, message)
			: new UnauthenticatedMoxfieldError(message);
	}
}
