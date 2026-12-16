import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import {
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	recentTagsCards,
	recentTagsDeck,
	requests,
} from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { CardTagPageSchema, CardTagRenameResultSchema, CardTagSchema, RecentTagsSchema } from '../../schema';
import CardTagsApi from './card-tags.api';

const BASE = 'https://api2.moxfield.com';
const LIST_URL = `${BASE}/card-tags`;

const api = new CardTagsApi(new JsonReader());

const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

describe('CardTagsApi.list', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('requests the card tags and parses the page', async () => {
		const page = await authenticated.list();

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(LIST_URL);
		expect(page.totalResults).toBe(2);
		expect(page.isEmpty).toBe(false);
		expect(page.data).toHaveLength(2);

		const first = page.data.at(0);
		expect(first?.name).toBe('ramp');
		expect(first?.card.name.startsWith('Kroxa')).toBe(true);
		expect(first?.deck?.name).toBe('Migrated Fixture Deck');
		expect(page.data.at(1)?.deck).toBeNull();
	});

	it('sends the filters and pagination parameters', async () => {
		await authenticated.list({
			deckId: 'GoaeQ',
			filter: '  ramp  ',
			pageNumber: 2,
			pageSize: 5,
			pricingProvider: 'cardkingdom',
		});

		expect(requestedUrl(0).search).toBe(
			'?pageNumber=2&pageSize=5&deckId=GoaeQ&filter=ramp&pricingProvider=cardkingdom'
		);
	});

	it('rejects an invalid page before sending the request', async () => {
		const error = await captureError(() => authenticated.list({ pageSize: 101 }));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('pageSize must be an integer between 1 and 100');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401 without a session', async () => {
		network.use(http.get(LIST_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.list());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		const page = await strict.list();

		expect(page.data).toHaveLength(2);
	});
});

describe('CardTagsApi.update', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('renames a deck tag with its deck id in the query', async () => {
		await authenticated.update('tag-01', { deckId: 'GoaeQ', name: '  mana ramp  ' });

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${LIST_URL}/tag-01?deckId=GoaeQ`);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(await request?.json()).toEqual({ name: 'mana ramp' });
	});

	it('renames a global tag without a deck id', async () => {
		await authenticated.update('tag-02', { name: 'removal' });

		expect(requestedUrl(0).href).toBe(`${LIST_URL}/tag-02`);
		expect(await requests.at(0)?.json()).toEqual({ name: 'removal' });
	});

	it('rejects a blank name and a blank id before sending the request', async () => {
		const nameError = await captureError(() => authenticated.update('tag-01', { name: ' ' }));
		expect(nameError).toBeInstanceOf(TypeError);
		expect((nameError as TypeError).message).toBe('name must not be empty');

		const idError = await captureError(() => authenticated.update(' ', { name: 'ramp' }));
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('id must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.update('tag-01', { name: 'mana ramp' })).toBeUndefined();
	});
});

describe('CardTagsApi.delete', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('deletes the tag with the list filters and parses the replacement page', async () => {
		const page = await authenticated.delete('tag-01', {
			deckId: 'GoaeQ',
			filter: 'ramp',
			pageNumber: 2,
			pageSize: 5,
			pricingProvider: 'cardkingdom',
		});

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(
			`${LIST_URL}/tag-01?deckId=GoaeQ&filter=ramp&pricingProvider=cardkingdom&pageNumber=2&pageSize=5`
		);
		expect(page.data.map(tag => tag.id)).toEqual(['tag-02']);
		expect(page.totalResults).toBe(1);
	});

	it('sends the deck filter when given', async () => {
		await authenticated.delete('tag-01', { filterDeckId: 'GoaeQ' });

		expect(requestedUrl(0).search).toBe('?filterDeckId=GoaeQ');
	});

	it('rejects a blank id before sending the request', async () => {
		const error = await captureError(() => authenticated.delete(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('id must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		const page = await strict.delete('tag-01');

		expect(page.data).toHaveLength(1);
	});
});

describe('CardTagsApi.rename', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('renames every tag with the old name', async () => {
		const result = await authenticated.rename('  ramp  ', '  mana ramp  ');

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${LIST_URL}/rename`);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(await request?.json()).toEqual({ newName: 'mana ramp', oldName: 'ramp' });
		expect(result).toEqual(cardTagRenameResult);
	});

	it('rejects blank names before sending the request', async () => {
		const oldError = await captureError(() => authenticated.rename(' ', 'ramp'));
		expect(oldError).toBeInstanceOf(TypeError);
		expect((oldError as TypeError).message).toBe('oldName must not be empty');

		const newError = await captureError(() => authenticated.rename('ramp', ' '));
		expect(newError).toBeInstanceOf(TypeError);
		expect((newError as TypeError).message).toBe('newName must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('validates the rename answer on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		const result = await strict.rename('ramp', 'mana ramp');

		expect(result.renamedDeckTagCount).toBe(1);
		expect(CardTagRenameResultSchema.safeParse(cardTagRenameResult).success).toBe(true);
	});
});

describe('CardTagsApi delete-all calls', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('deletes all tags, global tags and deck tags with their own routes', async () => {
		await authenticated.deleteAll();
		await authenticated.deleteGlobal();
		await authenticated.deleteDeck('GoaeQ');

		expect(requests.map(request => `${request.method} ${new URL(request.url).pathname}`)).toEqual([
			'DELETE /card-tags/all',
			'DELETE /card-tags',
			'DELETE /decks/GoaeQ/card-tags',
		]);
	});

	it('rejects a blank deck id before sending the request', async () => {
		const error = await captureError(() => authenticated.deleteDeck(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError for each call without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.deleteAll()),
			captureError(() => api.deleteGlobal()),
			captureError(() => api.deleteDeck('GoaeQ')),
		]);

		for (const [index, error] of errors.entries()) {
			const method = ['deleteAll', 'deleteGlobal', 'deleteDeck'][index] ?? '';
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
			expect((error as Error).message).toBe(`tags.${method}() needs a session`);
		}
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answers on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.deleteAll();
		await strict.deleteGlobal();
		await strict.deleteDeck('GoaeQ');
	});
});

describe('CardTagsApi recent tags', () => {
	const authenticated = new CardTagsApi(new JsonReader(fetch, authenticator), authenticator);

	it('requests the recent card tags', async () => {
		const tags = await authenticated.recentCardTags({ pageNumber: 2, pageSize: 5 });

		expect(requestedUrl(0).href).toBe(`${BASE}/v1/cards/tags?pageNumber=2&pageSize=5`);
		expect(tags.data).toEqual(['ramp', 'removal']);
	});

	it('requests the recent deck tags', async () => {
		const tags = await authenticated.recentDeckTags('GoaeQ', { pageSize: 10 });

		expect(requestedUrl(0).href).toBe(`${BASE}/v1/decks/GoaeQ/tags?pageSize=10`);
		expect(tags.data).toEqual(['ramp', 'tokens']);
	});

	it('rejects a blank deck id before sending the request', async () => {
		const error = await captureError(() => authenticated.recentDeckTags(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the reads answer 401', async () => {
		network.use(
			http.get(`${BASE}/v1/cards/tags`, () => new HttpResponse('unauthorized', { status: 401 })),
			http.get(`${BASE}/v1/decks/GoaeQ/tags`, () => new HttpResponse('unauthorized', { status: 401 }))
		);

		const errors = await Promise.all([
			captureError(() => api.recentCardTags()),
			captureError(() => api.recentDeckTags('GoaeQ')),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
	});

	it('validates both fixtures on the strict entrypoint', async () => {
		const strict = new CardTagsApi(new StrictReader(fetch, authenticator), authenticator);

		const cards = await strict.recentCardTags();
		const deck = await strict.recentDeckTags('GoaeQ');

		expect(cards.data).toEqual(['ramp', 'removal']);
		expect(deck.data).toEqual(['ramp', 'tokens']);
	});
});

describe('card tag schemas', () => {
	it('parses the recorded pages', () => {
		expect(CardTagPageSchema.safeParse(cardTags).success).toBe(true);
		expect(CardTagPageSchema.safeParse(cardTagsDeleted).success).toBe(true);
		expect(RecentTagsSchema.safeParse(recentTagsCards).success).toBe(true);
		expect(RecentTagsSchema.safeParse(recentTagsDeck).success).toBe(true);
	});

	it('rejects a page missing its pagination metadata', () => {
		expect(CardTagPageSchema.safeParse(without(cardTags, 'totalResults')).success).toBe(false);
	});

	it('rejects a tag missing its name', () => {
		const tag = cardTags.data.at(0);
		if (tag === undefined) {
			throw new TypeError('expected a fixture tag');
		}

		expect(CardTagSchema.safeParse(without(tag, 'name')).success).toBe(false);
	});

	it('rejects recent tags that are not strings', () => {
		expect(RecentTagsSchema.safeParse({ ...recentTagsCards, data: ['ramp', 1] }).success).toBe(false);
	});
});
