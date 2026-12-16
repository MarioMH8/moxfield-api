import { describe, expect, it } from 'bun:test';

import {
	deckCardAdd,
	deckCardCheapest,
	deckCardEdition,
	deckCardFinish,
	deckCardMove,
	deckCardRemoval,
	deckCardUpdate,
	deckCommanders,
	deckCompanion,
	deckEdhrec,
} from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';
import {
	DeckCardEditionResultSchema,
	DeckCardFinishResultSchema,
	DeckCardMoveSchema,
	DeckCardMutationSchema,
	DeckCardRemovalSchema,
	DeckCardUpdateResultSchema,
	DeckCommandersSchema,
	DeckEdhrecSchema,
} from '../../schema';

/*
 * The whole card surface on the strict entrypoint, driven by the recorded
 * fixtures: the ten mutations and the EDHREC read behind one instance. A
 * fixture that stops matching its schema, or an endpoint that stops being
 * wired to its response, fails here before a live mutation would have to
 * touch an account.
 */

const AUTH = { accessToken: 'token', userId: 'APbWA' };

const DECK = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 };

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const ANSWERS: Answer[] = [
	{ body: deckCardAdd, method: 'POST', path: '/v2/decks/GoaeQ/cards/mainboard' },
	{ body: deckCardUpdate, method: 'PUT', path: '/v2/decks/GoaeQ/cards/mainboard/EgDRZ' },
	{ body: deckCardRemoval, method: 'DELETE', path: '/v2/decks/GoaeQ/cards/mainboard/EgDRZ' },
	{ body: deckCardMove, method: 'POST', path: '/v4/decks/GoaeQ/mainboard/cards/EgDRZ/move-to/sideboard' },
	{ body: deckCommanders, method: 'PUT', path: '/v4/decks/GoaeQ/commanders' },
	{ body: deckCompanion, method: 'PUT', path: '/v2/decks/GoaeQ/cards/companions' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/GoaeQ/cards/companions' },
	{ body: deckCardFinish, method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/finish' },
	{ body: deckCardEdition, method: 'PUT', path: '/v2/decks/GoaeQ/cards/EgDRZ/edition' },
	{ body: deckCardCheapest, method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-cheapest' },
	{ body: undefined, method: 'POST', path: '/v3/decks/GoaeQ/use-cheapest' },
	{ body: undefined, method: 'POST', path: '/v3/decks/GoaeQ/use-preferred' },
	{ body: undefined, method: 'PUT', path: '/v2/decks/GoaeQ/cards/EgDRZ/color-id-override' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/color-id-override' },
	{ body: undefined, method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-cmc-override' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-cmc-override' },
	{ body: undefined, method: 'POST', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-mana-cost-override' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/GoaeQ/cards/EgDRZ/use-mana-cost-override' },
	{ body: undefined, method: 'POST', path: '/v1/decks/GoaeQ/cards/EgDRZ/use-primary-type-override' },
	{ body: undefined, method: 'DELETE', path: '/v1/decks/GoaeQ/cards/EgDRZ/use-primary-type-override' },
	{ body: undefined, method: 'POST', path: '/v1/decks/GoaeQ/colors/include/EgDRZ' },
	{ body: undefined, method: 'POST', path: '/v1/decks/GoaeQ/colors/exclude/EgDRZ' },
	{ body: deckEdhrec, method: 'POST', path: '/v2/decks/deck-01-public/edhrec' },
];

/**
 *Answers each request from the fixture that belongs to its route.
 */
function cardsFetcher(calls: { method: string; path: string }[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		const method = init?.method ?? 'GET';
		calls.push({ method, path: url.pathname });

		const answer = ANSWERS.find(candidate => candidate.method === method && candidate.path === url.pathname);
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

const OVERRIDES: [string, (decks: StrictMoxfieldApi['decks']) => Promise<unknown>][] = [
	['setCmcOverride', decks => decks.setCmcOverride(DECK, 'EgDRZ')],
	['unsetCmcOverride', decks => decks.unsetCmcOverride(DECK, 'EgDRZ')],
	['setColorIdentityOverride', decks => decks.setColorIdentityOverride(DECK, 'EgDRZ', ['B', 'R'])],
	['unsetColorIdentityOverride', decks => decks.unsetColorIdentityOverride(DECK, 'EgDRZ')],
	['setManaCostOverride', decks => decks.setManaCostOverride(DECK, 'EgDRZ')],
	['unsetManaCostOverride', decks => decks.unsetManaCostOverride(DECK, 'EgDRZ')],
	['setPrimaryTypeOverride', decks => decks.setPrimaryTypeOverride(DECK, 'EgDRZ')],
	['unsetPrimaryTypeOverride', decks => decks.unsetPrimaryTypeOverride(DECK, 'EgDRZ')],
];

describe('deck card surface on the strict entrypoint', () => {
	it('validates every card mutation and the EDHREC read', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: cardsFetcher(calls) });

		const added = await api.decks.addCard(DECK, 'mainboard', { cardId: 'LGNXZ', quantity: 1 });
		const updated = await api.decks.updateCard(DECK, 'mainboard', 'EgDRZ', { quantity: 4 });
		const removed = await api.decks.removeCard(DECK, 'mainboard', 'EgDRZ');
		const moved = await api.decks.moveCard(DECK, 'mainboard', 'EgDRZ', 'sideboard', { quantity: 1 });
		const commanders = await api.decks.setCommanders(DECK, { commanderCardId: 'L39zN' });
		const companion = await api.decks.setCompanion(DECK, 'LGNXZ');

		await api.decks.unsetCompanion(DECK);

		const finished = await api.decks.setFinish(DECK, 'EgDRZ', 'foil');
		const edition = await api.decks.setEdition(DECK, 'EgDRZ', { newEditionCardId: 'Y8PPa' });
		const cheapestCard = await api.decks.useCheapestCard(DECK, 'EgDRZ');

		await api.decks.useCheapest(DECK);
		await api.decks.usePreferred(DECK);
		await Promise.all(OVERRIDES.map(([, call]) => call(api.decks)));
		await api.decks.excludeColor(DECK, 'EgDRZ');
		await api.decks.includeColor(DECK, 'EgDRZ');

		const { recs } = await api.decks.edhrec('deck-01-public');

		expect(added.card.quantity).toBe(1);
		expect(updated.card.uniqueCardId).toBe('EgDRZ');
		expect(removed.autoBracket).toBe(2);
		expect(moved.sourceQuantity).toBe(0);
		expect(commanders.deck.publicId).toBe('deck-06-public');
		expect(companion.boardType).toBe('companions');
		expect(finished.finish).toBe('foil');
		expect(edition.card.uniqueCardId).toBe('EgDRZ');
		expect(cheapestCard.uniqueCardId).toBe('EgDRZ');
		expect(recs).toHaveLength(2);

		expect(
			calls.map(call => `${call.method} ${call.path}`).toSorted((left, right) => left.localeCompare(right))
		).toEqual(
			ANSWERS.map(answer => `${answer.method} ${answer.path}`).toSorted((left, right) =>
				left.localeCompare(right)
			)
		);
	});

	it('validates every override toggle on the strict entrypoint', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: cardsFetcher(calls) });

		const answers = await Promise.all(OVERRIDES.map(([, call]) => call(api.decks)));

		for (const answer of answers) {
			expect(answer).toBeUndefined();
		}
		expect(calls).toHaveLength(OVERRIDES.length);
	});
});

describe('deck card schemas', () => {
	it('parses every recorded or derived card answer', () => {
		expect(DeckCardMutationSchema.safeParse(deckCardAdd).success).toBe(true);
		expect(DeckCardUpdateResultSchema.safeParse(deckCardUpdate).success).toBe(true);
		expect(DeckCardFinishResultSchema.safeParse(deckCardFinish).success).toBe(true);
		expect(DeckCardEditionResultSchema.safeParse(deckCardEdition).success).toBe(true);
		expect(DeckCardRemovalSchema.safeParse(deckCardRemoval).success).toBe(true);
		expect(DeckCardMoveSchema.safeParse(deckCardMove).success).toBe(true);
		expect(DeckCommandersSchema.safeParse(deckCommanders).success).toBe(true);
		expect(DeckEdhrecSchema.safeParse(deckEdhrec).success).toBe(true);
	});

	it('rejects each answer when its defining field is gone', () => {
		const without = (value: object, key: string): Record<string, unknown> =>
			Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));

		expect(DeckCardMutationSchema.safeParse(without(deckCardAdd, 'card')).success).toBe(false);
		expect(DeckCardMoveSchema.safeParse(without(deckCardMove, 'sourceQuantity')).success).toBe(false);
		expect(DeckCommandersSchema.safeParse(without(deckCommanders, 'deck')).success).toBe(false);
		expect(DeckEdhrecSchema.safeParse(without(deckEdhrec, 'recs')).success).toBe(false);
	});

	it('accepts the empty answer the overrides and the colour calls promise', () => {
		expect(DeckCardRemovalSchema.safeParse({}).success).toBe(true);
	});
});
