import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const api = createApi({ auth: TEST_AUTH }).packages;
const strict = createStrictApi({ auth: TEST_AUTH }).packages;
const anonymous = createApi().packages;

describe('PackagesApi.create', () => {
	it('posts the complete payload and omits undefined optional fields', async () => {
		await api.create({
			description: 'Ramp package',
			mainboard: '1 Sol Ring',
			name: '  Ramp  ',
			pricingProvider: 'cardkingdom',
			sideboard: '',
			visibility: 'public',
		});

		expect(requestedUrl(0).pathname).toBe('/v2/packages');
		expect(lastRequest().method).toBe('POST');
		expect(await lastRequest().json()).toEqual({
			description: 'Ramp package',
			mainboard: '1 Sol Ring',
			name: 'Ramp',
			pricingProvider: 'cardkingdom',
			sideboard: '',
			visibility: 'public',
		});

		await strict.create({ name: 'Minimal', visibility: 'private' });
		expect(await lastRequest().json()).toEqual({ name: 'Minimal', visibility: 'private' });
	});

	it('rejects blank names, invalid visibility and unknown options before sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.create({ name: ' ', visibility: 'public' })),
			captureError(() => strict.create({ extra: true, name: 'X', visibility: 'public' } as never)),
			captureError(() => strict.create({ name: 'X', visibility: 'hidden' as never })),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session and maps 401', async () => {
		expect(await captureError(() => anonymous.create({ name: 'X', visibility: 'public' }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
		expect(requests).toHaveLength(0);

		network.use(http.post(`${BASE}/v2/packages`, () => new Response('unauthorized', { status: 401 })));
		expect(await captureError(() => api.create({ name: 'X', visibility: 'public' }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
	});
});

describe('PackagesApi.apply', () => {
	it('posts to both encoded public ids on strict and default', async () => {
		await api.apply('pkg/a', 'deck b');
		expect(requestedUrl(0).pathname).toBe('/v2/packages/pkg%2Fa/apply-to/deck%20b');
		expect(lastRequest().method).toBe('POST');

		await strict.apply('pkg', 'deck');
		expect(requestedUrl(1).pathname).toBe('/v2/packages/pkg/apply-to/deck');
	});

	it('rejects blank ids without sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.apply(' ', 'deck')),
			captureError(() => api.apply('pkg', ' ')),
		]);
		expect(errors.every(error => error instanceof TypeError)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session', async () => {
		expect(await captureError(() => anonymous.apply('pkg', 'deck'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});

describe('PackagesApi pins', () => {
	it('pins, unpins and reorders packages', async () => {
		await api.pin('pkg/1');
		expect(requestedUrl(0).pathname).toBe('/packages/pins/pkg%2F1');
		expect(lastRequest().method).toBe('POST');

		await api.unpin('pkg/2');
		expect(requestedUrl(1).pathname).toBe('/packages/pins/pkg%2F2');
		expect(lastRequest().method).toBe('DELETE');

		await api.reorderPins([' pkg-1 ', 'pkg-2']);
		expect(requestedUrl(2).pathname).toBe('/packages/pins/order');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual({ packageIds: ['pkg-1', 'pkg-2'] });

		await strict.pin('pkg-3');
		await strict.unpin('pkg-4');
		await strict.reorderPins(['pkg-4', 'pkg-3']);
		expect(await lastRequest().json()).toEqual({ packageIds: ['pkg-4', 'pkg-3'] });
	});

	it('rejects blank ids and invalid pin lists without sending', async () => {
		const errors = await Promise.all([
			captureError(() => api.pin(' ')),
			captureError(() => api.unpin(' ')),
			captureError(() => api.reorderPins(['pkg', ' '])),
			captureError(() => strict.reorderPins('pkg' as never)),
		]);
		expect(errors.every(error => error instanceof Error)).toBe(true);
		expect(requests).toHaveLength(0);
	});

	it('requires a session for every pin mutation', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.pin('pkg')),
			captureError(() => anonymous.unpin('pkg')),
			captureError(() => anonymous.reorderPins(['pkg'])),
		]);
		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
	});
});
