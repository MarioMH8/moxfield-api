import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { AccountContextType } from '../../schema/types';
import API_BASE_URL from '../base-url';

const LOGOUT_URL = `${API_BASE_URL}/v2/account/logout`;
const LOGOUT_EVERYWHERE_URL = `${API_BASE_URL}/v1/account/logout-everywhere`;

/**
 *A logout carries no arguments; the session supplies the credential.
 */
const LOGOUT_INIT: RequestInit = {
	body: JSON.stringify({}),
	headers: { 'Content-Type': 'application/json' },
	method: 'POST',
};

class AccountApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

	/**
	 * Closes the current session. The refresh cookie it invalidates stops
	 * working, so the caller has to sign in again to get a new one.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async logout(): Promise<void> {
		this.requireSession('logout');

		await this.reader.empty('accountLogout', LOGOUT_URL, LOGOUT_INIT);
	}

	/**
	 * Revokes every session of the account, including the ones opened on other
	 * devices, so every stored refresh cookie stops working.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async logoutEverywhere(): Promise<void> {
		this.requireSession('logoutEverywhere');

		await this.reader.empty('accountLogoutEverywhere', LOGOUT_EVERYWHERE_URL, LOGOUT_INIT);
	}

	/**
	 * Bootstraps the context of the signed-in account from its refresh cookie:
	 * profile, preferences, follows, wish list and the Commander card lists, in
	 * one request.
	 *
	 * Requires `auth` configured with a `refreshToken`. The session owns the
	 * request and adopts the fresh bearer token and the rotated refresh token
	 * the answer carries, so the caller only has to persist the value
	 * `onRefresh` receives. Without a session, or with one that holds a bare
	 * access token, this throws `UnauthenticatedMoxfieldError` instead of
	 * making an anonymous call.
	 */
	async startup(): Promise<AccountContextType> {
		return this.reader.parse('accountStartup', await this.requireSession('startup').startup());
	}

	/**
	 * The session every authenticated method needs. A missing one fails here,
	 * before any request, instead of turning into a silent anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): AccountSession {
		const session = this.session;
		if (session === undefined) {
			throw new UnauthenticatedMoxfieldError(`account.${method}() needs a session`);
		}

		return session;
	}
}

export default AccountApi;
