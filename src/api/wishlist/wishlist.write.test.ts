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

const api = createApi({ auth: TEST_AUTH }).wishlist;
const strict = createStrictApi({ auth: TEST_AUTH }).wishlist;
const anonymous = createApi().wishlist;

describe('WishlistApi.setPreferredPrinting', () => {
	it('puts the printing and finish for the encoded card id', async () => {
		await api.setPreferredPrinting('a/b', { cardId: '6gveR', finish: 'foil' });

		expect(requestedUrl(0).pathname).toBe('/preferred-printings/a%2Fb');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual({ cardId: '6gveR', finish: 'foil' });
	});

	it('rejects blank ids and invalid strict options before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.setPreferredPrinting(' ', { cardId: '6gveR', finish: 'foil' })),
			captureError(() => api.setPreferredPrinting('LK7Nd', { cardId: ' ', finish: 'foil' })),
			captureError(() => strict.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'matte' } as never)),
			captureError(() =>
				strict.setPreferredPrinting('LK7Nd', { cardId: '6gveR', extra: 1, finish: 'foil' } as never)
			),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(TypeError);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('requires a session', async () => {
		expect(
			await captureError(() => anonymous.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'foil' }))
		).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('WishlistApi.removePreferredPrinting', () => {
	it('deletes the preferred printing of one encoded card id', async () => {
		await api.removePreferredPrinting('LK7Nd');

		expect(requestedUrl(0).pathname).toBe('/preferred-printings/LK7Nd');
		expect(lastRequest().method).toBe('DELETE');
	});

	it('rejects a blank id and requires a session', async () => {
		expect(await captureError(() => api.removePreferredPrinting(' '))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);

		expect(await captureError(() => anonymous.removePreferredPrinting('LK7Nd'))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(requests).toHaveLength(0);
	});
});
