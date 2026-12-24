import { captureError, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

describe('profile writes coverage on strict', () => {
	it('runs every profile and account write on strict', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).account;
		const image = new Blob(['image'], { type: 'image/png' });

		await api.updateProfile({ displayName: 'Tester', profile: 'Hello' });
		await api.setProfileImage(image);
		await api.deleteProfileImage();
		await api.setBanner(image);
		await api.deleteBanner();
		await api.setDateOfBirth('1990-01-01');
		await api.setCollectionVisibility('public');
		await api.setContentPreferences('mature');
		await api.setViewSettings({ isDarkModeEnabled: true });
		await api.setUserPreferences({ collectionStyle: 'visual' });

		expect(requests).toHaveLength(10);
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual({ displayName: 'Tester', profile: 'Hello' });
		expect(requests.at(1)?.headers.get('content-type')?.startsWith('multipart/form-data; boundary=')).toBe(true);
		expect(await requests.at(9)?.json()).toEqual({ collectionStyle: 'visual' });
	});

	it('requires a session for every profile write', async () => {
		const anonymous = createStrictApi().account;
		const image = new Blob(['image']);

		expect(await captureError(() => anonymous.updateProfile({ displayName: 'x' }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => anonymous.setProfileImage(image))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.deleteProfileImage())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.setBanner(image))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.deleteBanner())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.setDateOfBirth('1990-01-01'))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => anonymous.setCollectionVisibility('public'))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => anonymous.setContentPreferences('mature'))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(await captureError(() => anonymous.setViewSettings({}))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.setUserPreferences({ a: true }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(requests).toHaveLength(0);
	});

	it('rejects invalid payloads on strict before sending', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).account;

		expect(await captureError(() => api.updateProfile({ extra: true } as never))).toBeInstanceOf(Error);
		expect(await captureError(() => api.setDateOfBirth(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.setCollectionVisibility('bogus' as never))).toBeInstanceOf(Error);
		expect(await captureError(() => api.setContentPreferences(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.setViewSettings({ unknown: true } as never))).toBeInstanceOf(Error);
		expect(await captureError(() => api.setUserPreferences({}))).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});
});
