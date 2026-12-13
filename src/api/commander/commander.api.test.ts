import { describe, expect, it } from 'bun:test';
import { http } from 'msw';

import { commanderExtraTurns, commanderGameChangers, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import JsonReader from '../../reader/json.reader';
import type { CardType, CommanderCardsType } from '../../schema';
import { CardSchema, CommanderCardsSchema } from '../../schema';
import CommanderApi from './commander.api';

const BASE = 'https://api2.moxfield.com';
const GAME_CHANGERS_URL = `${BASE}/v1/commander/game-changers`;

const api = new CommanderApi(new JsonReader());

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

const gameChangerCard = Object.values(commanderGameChangers.cards)[0];

describe('CommanderApi', () => {
	it('fetches the game changers from the expected path and returns a CardType[]', async () => {
		const cards: CardType[] = await api.gameChangers();

		expect(requestedUrl(0).pathname).toBe('/v1/commander/game-changers');
		expect(Array.isArray(cards)).toBe(true);
		expect(cards).toHaveLength(1);
		expect(cards[0]?.id).toBe('LRgXv');
		expect(cards[0]?.uniqueCardId).toBe('kqAAx');
		expect(cards[0]?.name).toContain('Oracle');
		expect(cards[0]?.set).toBe('thb');
	});

	it('fetches the extra turn cards from the expected path', async () => {
		const cards = await api.extraTurns();

		expect(requestedUrl(0).pathname).toBe('/v1/commander/extra-turns');
		expect(cards).toHaveLength(1);
		expect(cards[0]?.name).toBe('Expropriate');
		expect(cards[0]?.id).toBe('EZR1D');
	});

	it('fetches the mass land denial cards from the expected path', async () => {
		const cards = await api.massLandDenial();

		expect(requestedUrl(0).pathname).toBe('/v1/commander/mass-land-denial');
		expect(cards).toHaveLength(1);
		expect(cards[0]?.name).toBe('Impending Disaster');
		expect(cards[0]?.id).toBe('E6eNp');
	});

	it('drops the uniqueCardId map and keeps every card', async () => {
		network.use(
			http.get(GAME_CHANGERS_URL, ({ request }) => {
				requests.push(request);

				return Response.json({
					cards: {
						...commanderGameChangers.cards,
						...commanderExtraTurns.cards,
					},
				});
			})
		);

		const cards = await api.gameChangers();

		expect(cards).toHaveLength(2);
		expect(cards.map(card => card.uniqueCardId)).toEqual(['kqAAx', 'Lw1eG']);
	});
});

describe('commander schemas', () => {
	it('parses a recorded commander payload', () => {
		const result = CommanderCardsSchema.safeParse(commanderGameChangers);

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
