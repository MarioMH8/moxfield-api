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

describe('TradeBindersApi.update', () => {
	it('puts the changed fields, keeps nulls and encodes the id', async () => {
		const clear = JSON.parse('{"description":null}') as { description: null | string };
		const updated = await api.update('a/b', { ...clear, name: 'Renamed', visibility: 'private' });

		expect(requestedUrl(0).pathname).toBe('/v1/trade-binders/a%2Fb');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual(
			JSON.parse('{"description":null,"name":"Renamed","visibility":"private"}')
		);
		expect(updated.publicId).toBe(tradeBinder.publicId);
	});

	it('rejects an empty update, blank ids and invalid input before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.update('binder-1', {})),
			captureError(() => api.update(' ', { name: 'Renamed' })),
			captureError(() => api.update('binder-1', { name: ' ' })),
			captureError(() => strict.update('binder-1', { visibility: 'hidden' } as never)),
			captureError(() => strict.update('binder-1', { extra: true } as never)),
			captureError(() => anonymous.update('binder-1', { name: 'Renamed' })),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(TypeError);
		expect(errors[2]).toBeInstanceOf(TypeError);
		expect(errors[3]).toBeInstanceOf(Error);
		expect(errors[4]).toBeInstanceOf(Error);
		expect(errors[5]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('TradeBindersApi.delete', () => {
	it('deletes one binder with the optional deleteCards query flag', async () => {
		await api.delete('binder-1', { deleteCards: true });

		expect(requestedUrl(0).pathname).toBe('/v1/trade-binders/binder-1');
		expect(requestedUrl(0).searchParams.get('deleteCards')).toBe('true');
		expect(lastRequest().method).toBe('DELETE');

		await api.delete('a/b');

		expect(requestedUrl(1).pathname).toBe('/v1/trade-binders/a%2Fb');
		expect(requestedUrl(1).search).toBe('');
	});

	it('rejects a blank id, invalid options and a missing session', async () => {
		const errors = await Promise.all([
			captureError(() => api.delete(' ')),
			captureError(() => strict.delete('binder-1', { extra: true } as never)),
			captureError(() => strict.delete('binder-1', { deleteCards: 'yes' } as never)),
			captureError(() => anonymous.delete('binder-1')),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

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
