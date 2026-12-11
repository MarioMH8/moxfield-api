import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import type { CardType, CommanderCardsType } from '../../schema';
import { CardSchema, CommanderCardsSchema } from '../../schema';
import extraTurnsPayload from './fixtures/extra-turns.json';
import gameChangersPayload from './fixtures/game-changers.json';
import massLandDenialPayload from './fixtures/mass-land-denial.json';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;

const state = {
	nextResponse: (): Response => {
		throw new Error('unexpected request');
	},
	requestedUrls: [] as string[],
};

// eslint-disable-next-line unicorn/no-global-object-property-assignment
globalThis.fetch = ((input: RequestInfo | URL) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	state.requestedUrls.push(url);

	return Promise.resolve(state.nextResponse());
}) as typeof fetch;

const { default: CommanderApiClass } = await import('./commander.api');

const api = new CommanderApiClass();

function requestedUrl(index: number): string {
	const url = state.requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

const gameChangerCard = Object.values(gameChangersPayload.cards)[0];

describe('CommanderApi', () => {
	beforeEach(() => {
		state.requestedUrls.length = 0;
		state.nextResponse = () => {
			throw new Error('unexpected request');
		};
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('fetches the game changers from the expected path and returns a CardType[]', async () => {
		state.nextResponse = () => Response.json(gameChangersPayload);

		const cards: CardType[] = await api.gameChangers();

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/commander/game-changers');
		expect(Array.isArray(cards)).toBe(true);
		expect(cards).toHaveLength(1);
		expect(cards[0]?.id).toBe('LRgXv');
		expect(cards[0]?.uniqueCardId).toBe('kqAAx');
		expect(cards[0]?.name).toContain('Oracle');
		expect(cards[0]?.set).toBe('thb');
	});

	it('fetches the extra turn cards from the expected path', async () => {
		state.nextResponse = () => Response.json(extraTurnsPayload);

		const cards = await api.extraTurns();

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/commander/extra-turns');
		expect(cards).toHaveLength(1);
		expect(cards[0]?.name).toBe('Expropriate');
		expect(cards[0]?.id).toBe('EZR1D');
	});

	it('fetches the mass land denial cards from the expected path', async () => {
		state.nextResponse = () => Response.json(massLandDenialPayload);

		const cards = await api.massLandDenial();

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/commander/mass-land-denial');
		expect(cards).toHaveLength(1);
		expect(cards[0]?.name).toBe('Impending Disaster');
		expect(cards[0]?.id).toBe('E6eNp');
	});

	it('drops the uniqueCardId map and keeps every card', async () => {
		state.nextResponse = () =>
			Response.json({
				cards: {
					...gameChangersPayload.cards,
					...extraTurnsPayload.cards,
				},
			});

		const cards = await api.gameChangers();

		expect(cards).toHaveLength(2);
		expect(cards.map(card => card.uniqueCardId)).toEqual(['kqAAx', 'Lw1eG']);
	});
});

describe('commander schemas', () => {
	it('parses a recorded commander payload', () => {
		const result = CommanderCardsSchema.safeParse(gameChangersPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: CommanderCardsType = result.data;
			expect(Object.keys(parsed.cards)).toEqual(['kqAAx']);
		}
	});

	it('parses a single commander card with the existing card schema', () => {
		const result = CardSchema.safeParse(gameChangerCard);

		expect(result.success).toBe(true);
		if (result.success) {
			const parsed: CardType = result.data;
			expect(parsed.uniqueCardId).toBe('kqAAx');
		}
	});

	it('rejects a commander payload missing the cards record', () => {
		expect(CommanderCardsSchema.safeParse({}).success).toBe(false);
	});

	it('rejects a commander card missing a required field', () => {
		const payload = { cards: { kqAAx: without(gameChangerCard, 'name') } };

		expect(CommanderCardsSchema.safeParse(payload).success).toBe(false);
	});
});
