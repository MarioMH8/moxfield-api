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

	async deleteBanner(): Promise<void> {
		this.requireSession('deleteBanner');
		this.reader.validateInput('accountDeleteBanner', {});
		await this.reader.empty('accountDeleteBanner', `${API_BASE_URL}/v1/users/profile/background-image`, {
			method: 'DELETE',
		});
	}

	async deleteProfileImage(): Promise<void> {
		this.requireSession('deleteProfileImage');
		this.reader.validateInput('accountDeleteProfileImage', {});
		await this.reader.empty('accountDeleteProfileImage', `${API_BASE_URL}/v1/users/profile/image`, {
			method: 'DELETE',
		});
	}

	async logout(): Promise<void> {
		const session = this.requireSession('logout');
		await this.reader.empty('accountLogout', LOGOUT_URL, AccountApi.logoutInit(session));
	}

	async logoutEverywhere(): Promise<void> {
		const session = this.requireSession('logoutEverywhere');
		await this.reader.empty('accountLogoutEverywhere', LOGOUT_EVERYWHERE_URL, AccountApi.logoutInit(session));
	}

	async notificationPreferences(): Promise<NotificationPreferenceType> {
		this.requireSession('notificationPreferences');
		this.reader.validateInput('accountNotificationPreferences', {});

		return this.reader.json('accountNotificationPreferences', NOTIFICATION_PREFERENCES_URL, { method: 'GET' });
	}

	async setBanner(file: Blob): Promise<void> {
		this.requireSession('setBanner');
		const form = new FormData();
		form.append('file', file, file instanceof File && file.name !== '' ? file.name : 'banner.png');
		this.reader.validateInput('accountSetBanner', { file });
		await this.reader.empty('accountSetBanner', `${API_BASE_URL}/v1/users/profile/background-image`, {
			body: form,
			method: 'POST',
		});
	}

	async setCollectionVisibility(collectionVisibility: VisibilityType): Promise<void> {
		this.requireSession('setCollectionVisibility');
		this.reader.validateInput('accountSetCollectionVisibility', { collectionVisibility });
		await this.reader.empty('accountSetCollectionVisibility', `${API_BASE_URL}/v1/users/collection-visibility`, {
			body: JSON.stringify({ collectionVisibility }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	async setContentPreferences(matureContentPref: string): Promise<void> {
		this.requireSession('setContentPreferences');
		const value = Input.required(matureContentPref, 'matureContentPref');
		this.reader.validateInput('accountSetContentPreferences', { matureContentPref });
		await this.reader.empty('accountSetContentPreferences', `${API_BASE_URL}/v1/users/content-preferences`, {
			body: JSON.stringify({ matureContentPref: value }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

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

	async setProfileImage(file: Blob): Promise<void> {
		this.requireSession('setProfileImage');
		const form = new FormData();
		form.append('file', file, file instanceof File && file.name !== '' ? file.name : 'avatar.png');
		this.reader.validateInput('accountSetProfileImage', { file });
		await this.reader.empty('accountSetProfileImage', `${API_BASE_URL}/v1/users/profile/image`, {
			body: form,
			method: 'POST',
		});
	}

	async setUserPreferences(preferences: Record<string, boolean | number | string>): Promise<void> {
		this.requireSession('setUserPreferences');
		this.reader.validateInput('accountSetUserPreferences', { preferences });
		await this.reader.empty('accountSetUserPreferences', `${API_BASE_URL}/v1/user-preferences`, {
			body: JSON.stringify(preferences),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	async setViewSettings(settings: AccountViewSettingsType): Promise<void> {
		this.requireSession('setViewSettings');
		this.reader.validateInput('accountSetViewSettings', { settings });
		await this.reader.empty('accountSetViewSettings', `${API_BASE_URL}/v1/users/view-settings`, {
			body: JSON.stringify(settings),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	async startup(): Promise<AccountContextType> {
		return this.reader.parse('accountStartup', await this.requireSession('startup').startup());
	}

	async updateProfile(options: ProfileUpdateOptions): Promise<void> {
		this.requireSession('updateProfile');
		const form = new FormData();
		if (options.displayName !== undefined) {
			form.append('displayName', options.displayName);
		}
		if (options.location !== undefined) {
			form.append('location', options.location);
		}
		if (options.preferredPronouns !== undefined) {
			form.append('preferredPronouns', options.preferredPronouns);
		}
		if (options.profile !== undefined) {
			form.append('profile', options.profile);
		}
		this.reader.validateInput('accountUpdateProfile', { options });
		await this.reader.empty('accountUpdateProfile', `${API_BASE_URL}/v1/users/profile`, {
			body: form,
			method: 'PUT',
		});
	}

	private requireSession(method: string): AccountSession {
		const session = this.session;
		if (session === undefined) {
			throw new UnauthenticatedMoxfieldError(`account.${method}() needs a session`);
		}

		return session;
	}
}

export default AccountApi;
