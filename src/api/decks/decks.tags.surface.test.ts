import { describe, expect, it } from 'bun:test';

import {
	cardTagNames,
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	deckBracket,
	recentTagsCards,
	recentTagsDeck,
} from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';
import {
	CardTagNamesSchema,
	CardTagPageSchema,
	CardTagRenameResultSchema,
	CardTagSchema,
	DeckBracketSchema,
	RecentTagsSchema,
} from '../../schema';

function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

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
	{ body: cardTagRenameResult, method: 'PUT', path: '/card-tags/rename' },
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
		expect(CardTagRenameResultSchema.safeParse(cardTagRenameResult).success).toBe(true);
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
