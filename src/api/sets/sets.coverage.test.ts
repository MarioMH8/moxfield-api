import { leaSet, sets, setsUpcoming } from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { CardSchema, SetSchema } from '../../schemas/output';

const api = createStrictApi().sets;

/*
 * Every set read on `moxfield-api/strict` against its recorded fixture, so a
 * payload that stops matching its schema fails here before a live request
 * would tell anyone.
 */
describe('sets coverage on the strict entrypoint', () => {
	it('lists every set', async () => {
		const list = await api.list();

		expect(requestedUrl(0).pathname).toBe('/sets');
		expect(list).toHaveLength(sets.length);
		expect(list.map(entry => entry.abbreviation)).toEqual(sets.map(entry => entry.abbreviation));
		expect(list[0]?.releasedAt).toBeInstanceOf(Date);
	});

	it('lists the upcoming sets', async () => {
		const list = await api.upcoming();

		expect(requestedUrl(0).pathname).toBe('/sets/upcoming');
		expect(list).toHaveLength(setsUpcoming.length);
		expect(list.map(entry => entry.abbreviation)).toEqual(setsUpcoming.map(entry => entry.abbreviation));
	});

	it('reads one set with its cards', async () => {
		const { cards, set } = await api.get('lea');

		expect(requestedUrl(0).pathname).toBe('/sets/lea');
		expect(set.abbreviation).toBe('lea');
		expect(set.releasedAt).toBeInstanceOf(Date);
		expect(cards).toHaveLength(leaSet.cards.length);
		expect(cards.map(card => card.name)).toEqual(leaSet.cards.map(card => card.name));
	});

	it('sends no request when the set code is blank', async () => {
		const error = await captureError(() => api.get(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});
});

describe('set fixtures and schemas', () => {
	it('parses every recorded set and the expected card payloads', () => {
		expect(sets.every(entry => SetSchema.safeParse(entry).success)).toBe(true);
		expect(setsUpcoming.every(entry => SetSchema.safeParse(entry).success)).toBe(true);
		expect(SetSchema.safeParse(leaSet.set).success).toBe(true);
		expect(leaSet.cards.every(card => CardSchema.safeParse(card).success)).toBe(true);
	});

	it('rejects a set whose defining field is gone, unknown fields or an invalid set type', () => {
		expect(SetSchema.safeParse(without(sets[0], 'releasedAt')).success).toBe(false);
		expect(SetSchema.safeParse(without(sets[0], 'lastUpdatedAtUtc')).success).toBe(false);
		expect(SetSchema.safeParse({ ...sets[0], extra: true }).success).toBe(false);
		expect(SetSchema.safeParse({ ...sets[0], setType: 'bogus' }).success).toBe(false);
	});
});
