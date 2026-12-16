/**
 * A session captured from a browser sign-in. Moxfield issues a bearer token that
 * lasts 15 minutes and a rotating refresh token stored in the
 * `refresh_token_<userId>` cookie that lasts 30 days.
 *
 * At least one of `accessToken` or `refreshToken` is required: the first is
 * enough for a short script, the second lets the library renew the session by
 * itself.
 */
interface MoxfieldSessionOptions {
	/**
	 * Bearer token from the sign-in response. Moxfield expires it after 15 minutes.
	 */
	accessToken?: string;
	/**
	 * When `accessToken` stops being valid, when the caller knows it.
	 */
	expiration?: Date;
	/**
	 * Receives the rotated refresh token after a refresh, so the caller can store
	 * it. Moxfield rotates the cookie and keeps the previous value valid only for
	 * a short grace window. It runs after the session stored the new value; a
	 * throw propagates to the caller and the session keeps the new value.
	 */
	onRefresh?: (refreshToken: string) => void;
	/**
	 * Value of the `refresh_token_<userId>` cookie. Lasts 30 days and rotates.
	 */
	refreshToken?: string;
	/**
	 * `user_id` from the sign-in response, sent as `X-Session-User` on every
	 * authenticated request.
	 */
	userId: string;
}

type MoxfieldAuthOptions = MoxfieldSessionOptions & ({ accessToken: string } | { refreshToken: string });

/**
 * What the request pipeline needs from a session: the headers to attach and a
 * way to renew them when Moxfield answers `401`.
 */
interface RequestAuthenticator {
	/**
	 * Whether the session holds a refresh token and can renew itself.
	 */
	readonly canRefresh: boolean;
	/**
	 * User id the session belongs to, when the authenticator knows it.
	 */
	readonly userId?: string;
	/**
	 * Headers for the next request, renewing first when the token is about to
	 * expire.
	 */
	headers(): Promise<Record<string, string>>;
	/**
	 * Renews the session and throws `UnauthenticatedMoxfieldError` when it cannot.
	 */
	refresh(): Promise<void>;
}

/**
 * What a caller needs to start a session from its refresh cookie. The startup
 * endpoint exchanges that cookie for the whole account context and a fresh
 * bearer token, so the session owns the request and adopts the credentials the
 * answer carries.
 */
interface SessionStarter {
	/**
	 * Bootstraps the account context and adopts the bearer token, its expiration
	 * and the rotated refresh token. Throws `UnauthenticatedMoxfieldError` when
	 * the session holds no refresh token or Moxfield rejects it.
	 */
	startup(): Promise<unknown>;
}

type AccountSession = RequestAuthenticator & SessionStarter;

export type { AccountSession, MoxfieldAuthOptions, MoxfieldSessionOptions, RequestAuthenticator, SessionStarter };
