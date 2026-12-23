import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	AccountContextType,
	AccountViewSettingsType,
	NotificationPreferenceType,
	ProfileUpdateOptions,
	VisibilityType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';

const NOTIFICATION_PREFERENCES_URL = `${API_BASE_URL}/v1/notifications/preferences`;
const LOGOUT_URL = `${API_BASE_URL}/v2/account/logout`;
const LOGOUT_EVERYWHERE_URL = `${API_BASE_URL}/v1/account/logout-everywhere`;

class AccountApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

	/**
	 * Body of both logout calls: the web client sends `{ userId }` so Moxfield
	 * knows which session to revoke.
	 */
	private static logoutInit(session: AccountSession): RequestInit {
		if (session.userId === undefined) {
			throw new UnauthenticatedMoxfieldError('account logout needs a session user');
		}

		return {
			body: JSON.stringify({ userId: session.userId }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		};
	}

	/**
	 * Removes the profile banner (`DELETE /v1/users/profile/background-image`).
	 * Requires `auth`.
	 */
	async deleteBanner(): Promise<void> {
		this.requireSession('deleteBanner');
		this.reader.validateInput('accountDeleteBanner', {});
		await this.reader.empty('accountDeleteBanner', `${API_BASE_URL}/v1/users/profile/background-image`, {
			method: 'DELETE',
		});
	}

	/**
	 * Removes the profile image (`DELETE /v1/users/profile/image`). Requires `auth`.
	 */
	async deleteProfileImage(): Promise<void> {
		this.requireSession('deleteProfileImage');
		this.reader.validateInput('accountDeleteProfileImage', {});
		await this.reader.empty('accountDeleteProfileImage', `${API_BASE_URL}/v1/users/profile/image`, {
			method: 'DELETE',
		});
	}

	/**
	 * Closes the current session. The refresh cookie it invalidates stops
	 * working, so the caller has to sign in again to get a new one.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async logout(): Promise<void> {
		const session = this.requireSession('logout');

		await this.reader.empty('accountLogout', LOGOUT_URL, AccountApi.logoutInit(session));
	}

	/**
	 * Revokes every session of the account, including the ones opened on other
	 * devices, so every stored refresh cookie stops working.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async logoutEverywhere(): Promise<void> {
		const session = this.requireSession('logoutEverywhere');

		await this.reader.empty('accountLogoutEverywhere', LOGOUT_EVERYWHERE_URL, AccountApi.logoutInit(session));
	}

	/**
	 * Reads the notification delivery preferences of the signed-in account
	 * (`GET /v1/notifications/preferences`).
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async notificationPreferences(): Promise<NotificationPreferenceType> {
		this.requireSession('notificationPreferences');
		this.reader.validateInput('accountNotificationPreferences', {});

		return this.reader.json('accountNotificationPreferences', NOTIFICATION_PREFERENCES_URL, {
			method: 'GET',
		});
	}

	/**
	 * Uploads the profile banner (`POST /v1/users/profile/background-image`) as multipart.
	 * Requires `auth`.
	 */
	async setBanner(file: Blob): Promise<void> {
		this.requireSession('setBanner');
		this.reader.validateInput('accountSetBanner', { file });
		const form = new FormData();
		const name = file instanceof File && file.name !== '' ? file.name : 'banner.png';
		form.append('file', file, name);
		await this.reader.empty('accountSetBanner', `${API_BASE_URL}/v1/users/profile/background-image`, {
			body: form,
			method: 'POST',
		});
	}

	/**
	 * Sets the collection visibility (`PUT /v1/users/collection-visibility`).
	 * Requires `auth`.
	 */
	async setCollectionVisibility(collectionVisibility: VisibilityType): Promise<void> {
		this.requireSession('setCollectionVisibility');
		this.reader.validateInput('accountSetCollectionVisibility', { collectionVisibility });
		await this.reader.empty('accountSetCollectionVisibility', `${API_BASE_URL}/v1/users/collection-visibility`, {
			body: JSON.stringify({ visibility: collectionVisibility }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Saves the mature-content preference (`PUT /v1/users/content-preferences`).
	 * Requires `auth`.
	 */
	async setContentPreferences(matureContentPref: string): Promise<void> {
		this.requireSession('setContentPreferences');
		const value = Input.required(matureContentPref, 'matureContentPref');
		this.reader.validateInput('accountSetContentPreferences', { matureContentPref });
		await this.reader.empty('accountSetContentPreferences', `${API_BASE_URL}/v1/users/content-preferences`, {
			body: JSON.stringify({ matureContentPreference: value }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Sets the date of birth (`POST /v1/users/date-of-birth`). Requires `auth`.
	 */
	async setDateOfBirth(dateOfBirth: string): Promise<void> {
		this.requireSession('setDateOfBirth');
		const value = Input.required(dateOfBirth, 'dateOfBirth');
		this.reader.validateInput('accountSetDateOfBirth', { dateOfBirth });
		await this.reader.empty('accountSetDateOfBirth', `${API_BASE_URL}/v1/users/date-of-birth`, {
			body: JSON.stringify({ dateOfBirth: value }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Uploads the profile avatar (`POST /v1/users/profile/image`) as multipart.
	 * Requires `auth`.
	 */
	async setProfileImage(file: Blob): Promise<void> {
		this.requireSession('setProfileImage');
		this.reader.validateInput('accountSetProfileImage', { file });
		const form = new FormData();
		const name = file instanceof File && file.name !== '' ? file.name : 'avatar.png';
		form.append('file', file, name);
		await this.reader.empty('accountSetProfileImage', `${API_BASE_URL}/v1/users/profile/image`, {
			body: form,
			method: 'POST',
		});
	}

	/**
	 * Saves one or more per-user preferences (`PUT /v1/user-preferences`).
	 * Requires `auth`.
	 */
	async setUserPreferences(preferences: Record<string, boolean | number | string>): Promise<void> {
		this.requireSession('setUserPreferences');
		if (Object.keys(preferences).length === 0) {
			throw new TypeError('preferences must have at least one entry');
		}
		this.reader.validateInput('accountSetUserPreferences', { preferences });
		await this.reader.empty('accountSetUserPreferences', `${API_BASE_URL}/v1/user-preferences`, {
			body: JSON.stringify(preferences),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Saves the deck view settings (`PUT /v1/users/view-settings`). Requires `auth`.
	 */
	async setViewSettings(settings: AccountViewSettingsType): Promise<void> {
		this.requireSession('setViewSettings');
		this.reader.validateInput('accountSetViewSettings', { settings });
		await this.reader.empty('accountSetViewSettings', `${API_BASE_URL}/v1/users/view-settings`, {
			body: JSON.stringify(settings),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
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
	 * Updates the public profile (`PUT /v1/users/profile`). Requires `auth`.
	 */
	async updateProfile(options: ProfileUpdateOptions): Promise<void> {
		this.requireSession('updateProfile');
		this.reader.validateInput('accountUpdateProfile', { options });
		const payload: Record<string, string> = {};
		if (options.displayName !== undefined) {
			payload['displayName'] = options.displayName;
		}
		if (options.location !== undefined) {
			payload['location'] = options.location;
		}
		if (options.preferredPronouns !== undefined) {
			payload['preferredPronouns'] = options.preferredPronouns;
		}
		if (options.profile !== undefined) {
			payload['profile'] = options.profile;
		}

		await this.reader.empty('accountUpdateProfile', `${API_BASE_URL}/v1/users/profile`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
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
