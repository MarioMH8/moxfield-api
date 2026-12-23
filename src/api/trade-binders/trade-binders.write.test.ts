import { tradeBinder } from '@test/fixtures';
import {
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
} from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

const api = createApi({ auth: TEST_AUTH }).tradeBinders;
const strict = createStrictApi({ auth: TEST_AUTH }).tradeBinders;
const anonymous = createApi().tradeBinders;

describe('TradeBindersApi.create', () => {
	it('posts the binder fields and parses the new binder', async () => {
		const created = await api.create({
			description: 'Commander staples',
			name: 'Trade binder',
			visibility: 'public',
		});

		expect(requestedUrl(0).pathname).toBe('/v1/trade-binders');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({
			description: 'Commander staples',
			name: 'Trade binder',
			visibility: 'public',
		});
		expect(created.publicId).toBe(tradeBinder.publicId);
	});

	it('omits an unset description', async () => {
		await api.create({ name: 'Bulk rares', visibility: 'unlisted' });
		expect(await lastRequest().json()).toEqual({ name: 'Bulk rares', visibility: 'unlisted' });
	});

	it('rejects invalid input before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.create({ name: ' ', visibility: 'public' })),
			captureError(() => strict.create({ name: 'Binder', visibility: 'hidden' } as never)),
			captureError(() => strict.create({ extra: true, name: 'Binder', visibility: 'public' } as never)),
			captureError(() => anonymous.create({ name: 'Binder', visibility: 'public' })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});
