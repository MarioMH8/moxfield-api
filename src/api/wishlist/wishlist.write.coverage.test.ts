import { preferredPrintings } from '@test/fixtures';
import {
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';
import { PreferredPrintingPageSchema, PreferredPrintingSchema } from '../../schemas/output';

const strict = createStrictApi({ auth: TEST_AUTH }).wishlist;
const anonymous = createApi().wishlist;

/*
 * The preferred printing write surface on `moxfield-api/strict`: every
 * mutation runs against the handlers, invalid input stops before the request
 * and the authenticated calls stay behind a session.
 */
describe('preferred printing write coverage on the strict entrypoint', () => {
	it('sets and removes the preferred printing of one card', async () => {
		await strict.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'foil' });
		expect(requestedUrl(0).pathname).toBe('/preferred-printings/LK7Nd');
		expect(lastRequest().method).toBe('PUT');
		expect(await lastRequest().json()).toEqual({ cardId: '6gveR', finish: 'foil' });

		await strict.removePreferredPrinting('LK7Nd');
		expect(requestedUrl(1).pathname).toBe('/preferred-printings/LK7Nd');
		expect(lastRequest().method).toBe('DELETE');
	});

	it('clears every preferred printing and imports them from the collection', async () => {
		await strict.clearPreferredPrintings();
		expect(requestedUrl(0).pathname).toBe('/preferred-printings');
		expect(lastRequest().method).toBe('DELETE');

		await strict.importFromCollection({ clearExisting: true });
		expect(requestedUrl(1).pathname).toBe('/preferred-printings/import-from-collection');
		expect(requestedUrl(1).searchParams.get('clearExisting')).toBe('true');
		expect(lastRequest().method).toBe('POST');
	});

	it('rejects invalid input before sending a request', async () => {
		const calls = [
			() => strict.setPreferredPrinting(' ', { cardId: '6gveR', finish: 'foil' }),
			() => strict.setPreferredPrinting('LK7Nd', { cardId: ' ', finish: 'foil' }),
			() => strict.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'matte' } as never),
			() => strict.setPreferredPrinting('LK7Nd', { cardId: '6gveR', extra: 1, finish: 'foil' } as never),
			() => strict.removePreferredPrinting(' '),
			() => strict.importFromCollection({ clearExisting: 'yes' } as never),
			() => strict.importFromCollection({ extra: true } as never),
		];

		const errors = await Promise.all(calls.map(call => captureError(call)));

		expect(errors.filter(error => error instanceof Error)).toHaveLength(calls.length);
		expect(requests).toHaveLength(0);
	});

	it('keeps every mutation behind a session', async () => {
		const errors = await Promise.all([
			captureError(() => anonymous.setPreferredPrinting('LK7Nd', { cardId: '6gveR', finish: 'foil' })),
			captureError(() => anonymous.removePreferredPrinting('LK7Nd')),
			captureError(() => anonymous.clearPreferredPrintings()),
			captureError(() => anonymous.importFromCollection()),
		]);

		expect(errors.every(error => error instanceof UnauthenticatedMoxfieldError)).toBe(true);
		expect(requests).toHaveLength(0);
	});
});

describe('preferred printing fixtures and schemas', () => {
	it('parses the page and entries and rejects a missing field or finish', () => {
		expect(PreferredPrintingPageSchema.safeParse(preferredPrintings).success).toBe(true);
		expect(PreferredPrintingPageSchema.safeParse(without(preferredPrintings, 'data')).success).toBe(false);

		const entry = preferredPrintings.data[0];
		expect(PreferredPrintingSchema.safeParse(without(entry, 'card')).success).toBe(false);
		expect(PreferredPrintingSchema.safeParse({ ...entry, finish: 'matte' }).success).toBe(false);
	});
});
