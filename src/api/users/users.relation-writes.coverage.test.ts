import { userFollow } from '@test/fixtures';
import { BASE, captureError, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

describe('user relation writes coverage on strict', () => {
	it('runs follow, unfollow, block, unblock, mute and unmute on strict', async () => {
		const users = createStrictApi({ auth: TEST_AUTH }).users;

		expect(await users.follow('MarioMH')).toEqual(userFollow);
		expect(await users.unfollow('MarioMH')).toBeUndefined();
		expect(await users.block('MarioMH')).toBeUndefined();
		expect(await users.unblock('kylx0')).toBeUndefined();
		expect(await users.mute('MarioMH')).toBeUndefined();
		expect(await users.unmute('MarioMH')).toBeUndefined();

		expect(requests.map(request => `${request.method} ${request.url.replace(BASE, '')}`)).toEqual([
			'POST /v1/users/follow/MarioMH',
			'POST /v1/users/unfollow/MarioMH',
			'POST /v1/users/MarioMH/block',
			'DELETE /v1/users/blocked/kylx0',
			'POST /v1/users/MarioMH/mute',
			'DELETE /v1/users/muted/MarioMH',
		]);
	});

	it('requires a session for every relation mutation', async () => {
		const anonymous = createStrictApi().users;

		expect(await captureError(() => anonymous.follow('MarioMH'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unfollow('MarioMH'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.block('MarioMH'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unblock('kylx0'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.mute('MarioMH'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unmute('MarioMH'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('rejects blank parameters before sending', async () => {
		const users = createStrictApi({ auth: TEST_AUTH }).users;

		expect(await captureError(() => users.follow(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.unfollow(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.block(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.unblock(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.mute(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => users.unmute(' '))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});
});
