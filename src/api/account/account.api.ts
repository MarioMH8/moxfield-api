import type { SessionStarter } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { AccountContextType } from '../../schema/types';

class AccountApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: SessionStarter
	) {}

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
		const session = this.session;
		if (session === undefined) {
			throw new UnauthenticatedMoxfieldError('account.startup() needs a session with a refresh token');
		}

		return this.reader.parse('accountStartup', await session.startup());
	}
}

export default AccountApi;
