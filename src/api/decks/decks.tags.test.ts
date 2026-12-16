import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import {
	cardTagNames,
	cardTags,
	cardTagsDeleted,
	deckBracket,
	recentTagsCards,
	recentTagsDeck,
	requests,
} from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import StrictMoxfieldApi from '../../moxfield-api.strict';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import {
	CardTagNamesSchema,
	CardTagPageSchema,
	CardTagSchema,
	DeckBracketSchema,
	RecentTagsSchema,
} from '../../schema';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const PRIMER_URL = `${BASE}/v1/decks/GoaeQ/primer`;
const BRACKET_URL = `${BASE}/v1/decks/GoaeQ/bracket`;

const DECK_REF = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 };

const api = new DecksApi(new JsonReader());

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

describe('DecksApi.setPrimer', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('writes the primer with the internal deck id', async () => {
		await authenticated.setPrimer(DECK_REF, '## Introduction\n\nPlay the commander.');

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(PRIMER_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ content: '## Introduction\n\nPlay the commander.' });
	});

	it('keeps the primer verbatim, including an empty one', async () => {
		await authenticated.setPrimer(DECK_REF, '  line one\n');

		expect(await requests.at(0)?.json()).toEqual({ content: '  line one\n' });

		await authenticated.setPrimer(DECK_REF, '');

		expect(await requests.at(1)?.json()).toEqual({ content: '' });
	});

	it('rejects a blank deck id before sending the request', async () => {
		const error = await captureError(() => authenticated.setPrimer({ ...DECK_REF, id: '  ' }, 'intro'));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('id must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('rejects undefined content before sending the request', async () => {
		const error = await captureError(() => authenticated.setPrimer(DECK_REF, undefined as unknown as string));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('content must be a string');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setPrimer(DECK_REF, 'intro'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setPrimer() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.setPrimer(DECK_REF, 'intro');

		expect(answer).toBeUndefined();
	});
});

describe('DecksApi.setBracket', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('sets the bracket with the deck headers and parses the answer', async () => {
		const answer = await authenticated.setBracket(DECK_REF, { ignoreBrackets: false, userBracket: 2 });

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(BRACKET_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ ignoreBrackets: false, userBracket: 2 });
		expect(answer.bracket).toBe(2);
		expect(answer.autoBracket).toBe(2);
		expect(answer.ignoreBrackets).toBe(false);
	});

	it('sends only the explicit options', async () => {
		await authenticated.setBracket(DECK_REF, { userBracket: 3 });
		expect(await requests.at(0)?.json()).toEqual({ userBracket: 3 });

		await authenticated.setBracket(DECK_REF, { ignoreBrackets: true });
		expect(await requests.at(1)?.json()).toEqual({ ignoreBrackets: true });
	});

	it('rejects a bracket without any option', async () => {
		const error = await captureError(() => authenticated.setBracket(DECK_REF, {}));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('setBracket() needs userBracket or ignoreBrackets');
		expect(requests).toHaveLength(0);
	});

	it('rejects an out-of-range bracket before sending the request', async () => {
		const error = await captureError(() => authenticated.setBracket(DECK_REF, { userBracket: 6 }));

		expect(error).toBeInstanceOf(RangeError);
		expect((error as RangeError).message).toBe('userBracket must be an integer between 1 and 5');
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank deck id and an invalid version before sending the request', async () => {
		const idError = await captureError(() =>
			authenticated.setBracket({ ...DECK_REF, id: ' ' }, { userBracket: 2 })
		);
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('id must not be empty');

		const versionError = await captureError(() =>
			authenticated.setBracket({ ...DECK_REF, version: 0 }, { userBracket: 2 })
		);
		expect(versionError).toBeInstanceOf(RangeError);
		expect((versionError as RangeError).message).toBe('version must be a positive integer');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setBracket(DECK_REF, { userBracket: 2 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setBracket() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401 without a session', async () => {
		network.use(http.put(BRACKET_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.setBracket(DECK_REF, { userBracket: 2 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.setBracket(DECK_REF, { userBracket: 2 });

		expect(answer.bracket).toBe(2);
	});
});

describe('DecksApi.setCardTags', () => {
	const TAGS_URL = `${BASE}/v2/decks/GoaeQ/cards/LGNXZ/tags`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('replaces the card tags with the deck headers and parses the answer', async () => {
		const tags = await authenticated.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', '#!removal']);

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(TAGS_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ tags: ['#ramp', '#!removal'] });
		expect(tags).toEqual(cardTagNames);
	});

	it('clears the tags with an empty list', async () => {
		await authenticated.setCardTags(DECK_REF, 'LGNXZ', []);

		expect(await requests.at(0)?.json()).toEqual({ tags: [] });
	});

	it('rejects malformed tag lists before sending the request', async () => {
		const listError = await captureError(() =>
			authenticated.setCardTags(DECK_REF, 'LGNXZ', undefined as unknown as string[])
		);
		expect(listError).toBeInstanceOf(TypeError);
		expect((listError as TypeError).message).toBe('tags must be an array of non-empty strings');

		const blankError = await captureError(() => authenticated.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', ' ']));
		expect(blankError).toBeInstanceOf(TypeError);
		expect((blankError as TypeError).message).toBe('tags must be an array of non-empty strings');
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank card id before sending the request', async () => {
		const error = await captureError(() => authenticated.setCardTags(DECK_REF, ' ', ['#ramp']));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('cardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setCardTags(DECK_REF, 'LGNXZ', ['#ramp']));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setCardTags() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const tags = await strict.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', '#!removal']);

		expect(tags).toEqual(cardTagNames);
	});
});

describe('deck bracket schema', () => {
	it('parses the recorded bracket answer', () => {
		const result = DeckBracketSchema.safeParse(deckBracket);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.ignoreBrackets).toBe(false);
		}
	});

	it('rejects a bracket answer without its ignore flag', () => {
		expect(DeckBracketSchema.safeParse(without(deckBracket, 'ignoreBrackets')).success).toBe(false);
	});
});

describe('card tag names schema', () => {
	it('parses the recorded tag names', () => {
		const result = CardTagNamesSchema.safeParse(cardTagNames);

		expect(result.success).toBe(true);
	});

	it('rejects a tag list with a non-string entry', () => {
		expect(CardTagNamesSchema.safeParse(['#ramp', 1]).success).toBe(false);
	});
});

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const SURFACE_ANSWERS: readonly Answer[] = [
	{ body: deckBracket, method: 'PUT', path: '/v1/decks/GoaeQ/bracket' },
	{ body: undefined, method: 'PUT', path: '/v1/decks/GoaeQ/primer' },
	{ body: cardTagNames, method: 'PUT', path: '/v2/decks/GoaeQ/cards/LGNXZ/tags' },
	{ body: cardTags, method: 'GET', path: '/card-tags' },
	{ body: undefined, method: 'PUT', path: '/card-tags/tag-01' },
	{ body: cardTagsDeleted, method: 'DELETE', path: '/card-tags/tag-01' },
	{ body: undefined, method: 'PUT', path: '/card-tags/rename' },
	{ body: undefined, method: 'DELETE', path: '/card-tags/all' },
	{ body: undefined, method: 'DELETE', path: '/card-tags' },
	{ body: undefined, method: 'DELETE', path: '/decks/GoaeQ/card-tags' },
	{ body: recentTagsCards, method: 'GET', path: '/v1/cards/tags' },
	{ body: recentTagsDeck, method: 'GET', path: '/v1/decks/GoaeQ/tags' },
];

function tagsSurfaceFetcher(calls: { method: string; path: string }[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		const method = init?.method ?? 'GET';
		calls.push({ method, path: url.pathname });

		const answer = SURFACE_ANSWERS.find(
			candidate => candidate.method === method && candidate.path === url.pathname
		);
		if (answer === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}
		if (answer.body === undefined) {
			return Promise.resolve(new Response(undefined, { status: 204 }));
		}

		return Promise.resolve(
			Response.json(answer.body as Record<string, unknown>, { headers: { 'content-type': 'application/json' } })
		);
	}) as typeof fetch;
}

describe('deck tags surface on the strict entrypoint', () => {
	const AUTH = { accessToken: 'token', userId: 'APbWA' };
	const DECK = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 };

	it('validates every primer, bracket and tag call against its fixture', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: tagsSurfaceFetcher(calls) });

		await api.decks.setPrimer(DECK, '## Intro');
		const bracket = await api.decks.setBracket(DECK, { userBracket: 2 });
		const cardTagsResponse = await api.decks.setCardTags(DECK, 'LGNXZ', ['#ramp']);
		const page = await api.tags.list();
		await api.tags.update('tag-01', { deckId: 'GoaeQ', name: 'mana ramp' });
		const deleted = await api.tags.delete('tag-01');
		await api.tags.rename('ramp', 'mana ramp');
		await api.tags.deleteAll();
		await api.tags.deleteGlobal();
		await api.tags.deleteDeck('GoaeQ');
		const recentCards = await api.tags.recentCardTags();
		const recentDeck = await api.tags.recentDeckTags('GoaeQ');

		expect(bracket.ignoreBrackets).toBe(false);
		expect(cardTagsResponse).toEqual(cardTagNames);
		expect(page.data).toHaveLength(2);
		expect(deleted.data.map(tag => tag.id)).toEqual(['tag-02']);
		expect(recentCards.data).toEqual(['ramp', 'removal']);
		expect(recentDeck.data).toEqual(['ramp', 'tokens']);

		expect(
			calls.map(call => `${call.method} ${call.path}`).toSorted((left, right) => left.localeCompare(right))
		).toEqual(
			SURFACE_ANSWERS.map(answer => `${answer.method} ${answer.path}`).toSorted((left, right) =>
				left.localeCompare(right)
			)
		);
	});

	it('parses every fixture and rejects each answer when its defining field is gone', () => {
		expect(DeckBracketSchema.safeParse(deckBracket).success).toBe(true);
		expect(CardTagNamesSchema.safeParse(cardTagNames).success).toBe(true);
		expect(CardTagPageSchema.safeParse(cardTags).success).toBe(true);
		expect(CardTagPageSchema.safeParse(cardTagsDeleted).success).toBe(true);
		expect(RecentTagsSchema.safeParse(recentTagsCards).success).toBe(true);
		expect(RecentTagsSchema.safeParse(recentTagsDeck).success).toBe(true);

		expect(DeckBracketSchema.safeParse(without(deckBracket, 'ignoreBrackets')).success).toBe(false);
		expect(CardTagPageSchema.safeParse(without(cardTags, 'data')).success).toBe(false);
		expect(RecentTagsSchema.safeParse(without(recentTagsCards, 'data')).success).toBe(false);
		expect(RecentTagsSchema.safeParse({ ...recentTagsCards, data: [1] }).success).toBe(false);

		const tag = cardTags.data.at(0);
		if (tag === undefined) {
			throw new TypeError('expected a fixture tag');
		}
		expect(CardTagSchema.safeParse(without(tag, 'card')).success).toBe(false);
	});
});
