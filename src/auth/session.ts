import API_BASE_URL from '../api/base-url';
import { MoxfieldError, RateLimitedMoxfieldError, UnauthenticatedMoxfieldError } from '../error';
import type { FetcherType } from '../fetcher/fetcher.type';
import MOXFIELD_USER_AGENT from '../fetcher/user-agent';
import type { MoxfieldAuthOptions, RequestAuthenticator } from './auth.type';

/**
 * Renew before the bearer token expires instead of waiting for the first `401`.
 */
const EXPIRATION_MARGIN_MS = 30_000;

const REFRESH_URL = `${API_BASE_URL}/v1/account/token/refresh`;

interface RefreshPayload {
	access_token?: unknown;
	expiration?: unknown;
}

function refreshCookie(userId: string, refreshToken: string): string {
	return `refresh_token=${refreshToken}; refresh_token_${userId}=${refreshToken}`;
}

/**
 * Value of the cookie called `name` in one `Set-Cookie` header. A header may
 * carry several cookies joined by commas, so every pair is checked.
 */
function cookieValue(header: string, name: string): string | undefined {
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
 * Reads the rotated refresh token from the `Set-Cookie` headers. Moxfield rotates
 * it on some refreshes and keeps the previous value valid for a short grace
 * window, so a refresh that returns no cookie means the stored one is still good.
 */
function rotatedRefreshToken(headers: Headers, userId: string): string | undefined {
	const cookies =
		typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie') ?? ''];

	for (const name of [`refresh_token_${userId}`, 'refresh_token']) {
		for (const header of cookies) {
			const value = cookieValue(header, name);
			if (value !== undefined) {
				return value;
			}
		}
	}

	return undefined;
}

/**
 * Holds the credentials of one Moxfield session and turns them into the headers
 * every request needs. With a refresh token it renews itself, sharing a single
 * in-flight request between concurrent callers, and reports the rotated token
 * through `onRefresh` so the caller can persist it.
 */
export default class MoxfieldSession implements RequestAuthenticator {
	private accessToken: string | undefined;
	private expiration: number | undefined;
	private refreshToken: string | undefined;
	private refreshing: Promise<void> | undefined;

	constructor(
		private readonly fetcher: FetcherType,
		private readonly options: MoxfieldAuthOptions
	) {
		this.accessToken = options.accessToken;
		this.refreshToken = options.refreshToken;
		this.expiration = options.expiration?.getTime();
	}

	get canRefresh(): boolean {
		return this.refreshToken !== undefined;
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

	private async runRefresh(): Promise<void> {
		const refreshToken = this.refreshToken;
		if (refreshToken === undefined) {
			throw new UnauthenticatedMoxfieldError('the session has no refresh token');
		}

		const response = await this.fetcher(REFRESH_URL, {
			body: JSON.stringify({ isAppLogin: false, userId: this.options.userId }),
			headers: {
				'Content-Type': 'application/json',
				cookie: refreshCookie(this.options.userId, refreshToken),
				'User-Agent': MOXFIELD_USER_AGENT,
			},
			method: 'POST',
		});

		if (!response.ok) {
			const message =
				`Moxfield rejected the refresh token with ${String(response.status)} ${response.statusText}`.trim();

			if (response.status === 429) {
				const retryAfterHeader = response.headers.get('Retry-After');
				const retryAfter = retryAfterHeader === null ? undefined : Number.parseInt(retryAfterHeader, 10);
				throw new RateLimitedMoxfieldError(retryAfter);
			}
			throw response.status >= 500
				? new MoxfieldError(response.status, message)
				: new UnauthenticatedMoxfieldError(message);
		}

		const payload = (await response.json()) as RefreshPayload;
		if (typeof payload.access_token !== 'string') {
			throw new UnauthenticatedMoxfieldError('the refresh response carried no access token');
		}

		this.accessToken = payload.access_token;
		const expiration = typeof payload.expiration === 'string' ? Date.parse(payload.expiration) : NaN;
		this.expiration = Number.isNaN(expiration) ? undefined : expiration;

		const rotated = rotatedRefreshToken(response.headers, this.options.userId);
		if (rotated !== undefined && rotated !== this.refreshToken) {
			this.refreshToken = rotated;
			this.options.onRefresh?.(rotated);
		}
	}
}
