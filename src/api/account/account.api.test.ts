import { accountContext, notificationPreferences } from '@test/fixtures';
import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requests,
	STARTUP_URL,
	TEST_AUTH,
	USER_ID,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { AccountPreferencesType, AccountViewSettingsType, VisibilityType } from '../../schemas/output';
import { AccountContextSchema, NotificationPreferencesSchema } from '../../schemas/output';

function authenticated(rotated: string[] = []) {
	const api = createApi({
		auth: {
			onRefresh: token => {
				rotated.push(token);
			},
			refreshToken: 'refresh',
			userId: USER_ID,
		},
	});

	return { account: api.account, api };
}

describe('AccountApi.startup', () => {
	it('bootstraps the account context with the refresh cookie', async () => {
		const { account } = authenticated();

		const context = await account.startup();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(STARTUP_URL);
		expect(lastRequest().method).toBe('POST');

		const request = lastRequest();
		expect(request.headers.get('cookie')).toBe(`refresh_token=refresh; refresh_token_${USER_ID}=refresh`);
		expect(request.headers.get('content-type')).toBe('application/json');
		expect(request.headers.has('authorization')).toBe(false);

		expect(context.refresh.user_name).toBe('MoxfieldTester');
		expect(context.refresh.permissions).toEqual(['adult']);
		expect(context.refresh.expiration).toBeInstanceOf(Date);
		expect(context.follows.following).toEqual({ friendone: true, friendtwo: false });
		expect(context.wishList.deck.publicId).toBe('wish-list-public-id');
		expect(context.wishList.viewerInfo.isOwner).toBe(true);
		expect(context.allLists.gameChangers).toEqual({ 'card-03': true });
		expect(context.commanderBrackets.rulesVersion).toBe(2);
		expect(context.muted).toEqual([]);
	});

	it('sends the body Moxfield expects from the web client', async () => {
		const { account } = authenticated();

		await account.startup();

		expect(await lastRequest().text()).toBe(JSON.stringify({ ignoreCookie: false, isAppLogin: false }));
	});

	it('adopts the fresh bearer token the answer carries', async () => {
		const { account, api } = authenticated();

		await account.startup();
		await api.hubs.list();

		expect(requests).toHaveLength(2);
		expect(lastRequest().headers.get('authorization')).toBe('Bearer sanitized-access-token');
		expect(lastRequest().headers.get('x-session-user')).toBe(USER_ID);
	});

	it('reports the rotated refresh token', async () => {
		const rotated: string[] = [];
		const { account } = authenticated(rotated);

		await account.startup();

		expect(rotated).toEqual(['sanitized-refresh-token']);
	});

	it('uses the rotated token on the next credential request', async () => {
		const rotated: string[] = [];
		const { account } = authenticated(rotated);

		await account.startup();
		await account.startup();

		expect(lastRequest().headers.get('cookie')).toBe(
			`refresh_token=sanitized-refresh-token; refresh_token_${USER_ID}=sanitized-refresh-token`
		);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const api = createApi().account;

		const error = await captureError(() => api.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the session holds no refresh token', async () => {
		const api = createApi({ auth: { accessToken: 'token', userId: USER_ID } }).account;

		const error = await captureError(() => api.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the cookie', async () => {
		network.use(http.post(STARTUP_URL, () => new HttpResponse('', { status: 401 })));

		const { account } = authenticated();

		const error = await captureError(() => account.startup());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('AccountApi.logout', () => {
	function withSession() {
		return createApi({ auth: TEST_AUTH }).account;
	}

	it('closes the current session', async () => {
		const api = withSession();

		await api.logout();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(`${BASE}/v2/account/logout`);
		expect(lastRequest().method).toBe('POST');
		expect(lastRequest().headers.get('authorization')).toBe('Bearer token');
		expect(await lastRequest().json()).toEqual({ userId: USER_ID });
	});

	it('revokes every session of the account', async () => {
		const api = withSession();

		await api.logoutEverywhere();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(`${BASE}/v1/account/logout-everywhere`);
		expect(lastRequest().headers.get('authorization')).toBe('Bearer token');
		expect(await lastRequest().json()).toEqual({ userId: USER_ID });
	});

	it('reads the empty answer of a logout on the strict entrypoint', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).account;

		expect(await api.logout()).toBeUndefined();
		expect(requests).toHaveLength(1);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const api = createApi().account;

		expect(await captureError(() => api.logout())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => api.logoutEverywhere())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when Moxfield rejects the session', async () => {
		network.use(http.post(`${BASE}/v2/account/logout`, () => new HttpResponse('', { status: 401 })));

		const api = withSession();

		expect(await captureError(() => api.logout())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('AccountApi.notificationPreferences', () => {
	it('reads the notification preferences of the signed-in account', async () => {
		const api = createApi({ auth: TEST_AUTH }).account;

		const preferences = await api.notificationPreferences();

		expect(requests).toHaveLength(1);
		expect(lastRequest().url).toBe(`${BASE}/v1/notifications/preferences`);
		expect(lastRequest().method).toBe('GET');
		expect(lastRequest().headers.get('authorization')).toBe('Bearer token');
		expect(preferences).toEqual(notificationPreferences);
	});

	it('validates the preferences on the strict entrypoint', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).account;

		const preferences = await api.notificationPreferences();

		expect(preferences[0]?.notificationType).toBe('deckComment');
		expect(NotificationPreferencesSchema.safeParse(preferences).success).toBe(true);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const api = createApi().account;

		expect(await captureError(() => api.notificationPreferences())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('AccountApi.updateProfile', () => {
	it('updates the public profile with a JSON payload', async () => {
		const api = createApi({ auth: TEST_AUTH }).account;

		await api.updateProfile({
			displayName: 'Tester',
			location: 'Spain',
			preferredPronouns: 'they/them',
			profile: 'Hello',
		});

		expect(lastRequest().url).toBe(`${BASE}/v1/users/profile`);
		expect(lastRequest().method).toBe('PUT');
		expect(lastRequest().headers.get('content-type')).toBe('application/json');
		expect(await lastRequest().json()).toEqual({
			displayName: 'Tester',
			location: 'Spain',
			preferredPronouns: 'they/them',
			profile: 'Hello',
		});
	});

	it('requires a session and validates options on strict', async () => {
		expect(await captureError(() => createApi().account.updateProfile({ displayName: 'x' }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		const strict = createStrictApi({ auth: TEST_AUTH }).account;
		expect(await captureError(() => strict.updateProfile({ extra: true } as never))).toBeInstanceOf(Error);
	});
});

describe('AccountApi profile images', () => {
	it('uploads and deletes the profile image and banner as multipart', async () => {
		const api = createApi({ auth: TEST_AUTH }).account;
		const image = new Blob(['image'], { type: 'image/png' });

		await api.setProfileImage(image);
		await api.deleteProfileImage();
		await api.setBanner(image);
		await api.deleteBanner();

		expect(requests.map(request => `${request.method} ${request.url.replace(BASE, '')}`)).toEqual([
			'POST /v1/users/profile/image',
			'DELETE /v1/users/profile/image',
			'POST /v1/users/profile/background-image',
			'DELETE /v1/users/profile/background-image',
		]);
		expect(requests.at(0)?.headers.get('content-type')?.startsWith('multipart/form-data; boundary=')).toBe(true);
		const form = await requests.at(0)?.formData();
		expect(form?.get('file')).toBeInstanceOf(File);
	});

	it('requires a session', async () => {
		const anonymous = createApi().account;
		const image = new Blob(['image']);

		expect(await captureError(() => anonymous.setProfileImage(image))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.deleteProfileImage())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.setBanner(image))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.deleteBanner())).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('AccountApi account preferences writes', () => {
	it('writes birth date, visibility, content preferences, view settings and user preferences', async () => {
		const api = createApi({ auth: TEST_AUTH }).account;

		await api.setDateOfBirth('1990-01-01');
		await api.setCollectionVisibility('public');
		await api.setContentPreferences('mature');
		await api.setViewSettings({ isDarkModeEnabled: true });
		await api.setUserPreferences({ collectionStyle: 'visual' });

		expect(requests.map(request => `${request.method} ${request.url.replace(BASE, '')}`)).toEqual([
			'POST /v1/users/date-of-birth',
			'PUT /v1/users/collection-visibility',
			'PUT /v1/users/content-preferences',
			'PUT /v1/users/view-settings',
			'PUT /v1/user-preferences',
		]);
		expect(await requests.at(0)?.json()).toEqual({ dateOfBirth: '1990-01-01' });
		expect(await requests.at(1)?.json()).toEqual({ visibility: 'public' });
		expect(await requests.at(2)?.json()).toEqual({ matureContentPreference: 'mature' });
		expect(await requests.at(3)?.json()).toEqual({ isDarkModeEnabled: true });
		expect(await requests.at(4)?.json()).toEqual({ collectionStyle: 'visual' });
	});

	it('requires a session, rejects blank values and validates strict inputs', async () => {
		const anonymous = createApi().account;
		const strict = createStrictApi({ auth: TEST_AUTH }).account;

		expect(await captureError(() => anonymous.setDateOfBirth('1990-01-01'))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => strict.setDateOfBirth(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => strict.setContentPreferences(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => strict.setCollectionVisibility('bogus' as never))).toBeInstanceOf(Error);
		expect(await captureError(() => strict.setUserPreferences({}))).toBeInstanceOf(Error);
		expect(await captureError(() => strict.setViewSettings({ unknown: true } as never))).toBeInstanceOf(Error);
	});
});

describe('account context schema', () => {
	it('parses a recorded startup answer', () => {
		const result = AccountContextSchema.safeParse(accountContext);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.refresh.user_name).toBe('MoxfieldTester');
			expect(result.data.wishList.deck.name).toBe('Wish List');
			expect(Object.keys(result.data.allLists).toSorted((left, right) => left.localeCompare(right))).toEqual([
				'extraTurns',
				'gameChangers',
				'massLandDenial',
				'tutors',
			]);
		}
	});

	it('rejects an answer without the session', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'refresh')).success).toBe(false);
	});

	it('rejects an answer without the Commander card lists', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'allLists')).success).toBe(false);
	});

	it('rejects a session without its permissions', () => {
		const refresh = without(accountContext.refresh, 'permissions');

		expect(AccountContextSchema.safeParse({ ...accountContext, refresh }).success).toBe(false);
	});

	it('rejects an answer without the Commander bracket data', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'commanderBrackets')).success).toBe(false);
	});

	it('rejects an answer without the muted users list', () => {
		expect(AccountContextSchema.safeParse(without(accountContext, 'muted')).success).toBe(false);
	});

	it('rejects a wish list without the viewer state', () => {
		const wishList = without(accountContext.wishList, 'viewerInfo');

		expect(AccountContextSchema.safeParse({ ...accountContext, wishList }).success).toBe(false);
	});

	it('rejects the removed check_promos flag', () => {
		const refresh = { ...accountContext.refresh, check_promos: true };

		expect(AccountContextSchema.safeParse({ ...accountContext, refresh }).success).toBe(false);
	});

	it('types preferences, view settings, collectionVisibility and matureContentPref', () => {
		const result = AccountContextSchema.safeParse(accountContext);

		expect(result.success).toBe(true);
		if (result.success) {
			const { refresh } = result.data;
			const preferences: AccountPreferencesType = refresh.preferences;
			const viewSettings: AccountViewSettingsType = refresh.view_settings;
			const collectionVisibility: VisibilityType = refresh.collectionVisibility;
			const matureContentPref: string = refresh.mature_content_pref;

			expect(preferences.collectionStyle).toBe('visual');
			expect(viewSettings.viewMode).toBe('table');
			expect(collectionVisibility).toBe('unlisted');
			expect(matureContentPref).toBe('noMatureContent');
		}
	});

	it('rejects unknown preference and view setting flags', () => {
		const preferences = { ...accountContext.refresh.preferences, newPreference: true };
		const viewSettings = { ...accountContext.refresh.view_settings, newViewSetting: true };

		expect(
			AccountContextSchema.safeParse({
				...accountContext,
				refresh: { ...accountContext.refresh, preferences },
			}).success
		).toBe(false);
		expect(
			AccountContextSchema.safeParse({
				...accountContext,
				refresh: { ...accountContext.refresh, view_settings: viewSettings },
			}).success
		).toBe(false);
	});

	it('parses a muted user entry', () => {
		const muted = [
			{
				id: 'muted-01',
				mutedAtUtc: '2026-10-01T10:00:00.000Z',
				user: { badges: [], displayName: undefined, profileImageUrl: undefined, userName: 'muted-tester' },
			},
		];

		const result = AccountContextSchema.safeParse({ ...accountContext, muted });

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.muted.at(0)?.mutedAtUtc).toBeInstanceOf(Date);
			expect(result.data.muted.at(0)?.user.userName).toBe('muted-tester');
		}
	});
});
