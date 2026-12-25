import {
	deckCardAdd,
	deckCardCheapest,
	deckCardFinish,
	deckCardMove,
	deckCardRemoval,
	deckCardUpdate,
} from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import { createApi, DECK_REF, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

const CARD_ID = 'LGNXZ';

describe('MCP authenticated deck card tools', () => {
	it('registers the deck card, commander and override tools', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'add_card',
				'update_card',
				'remove_card',
				'move_card',
				'set_commanders',
				'set_companion',
				'unset_companion',
				'set_finish',
				'set_edition',
				'use_cheapest',
				'use_cheapest_card',
				'use_preferred',
				'set_cmc_override',
				'unset_cmc_override',
				'set_mana_cost_override',
				'unset_mana_cost_override',
				'set_primary_type_override',
				'unset_primary_type_override',
				'set_color_identity_override',
				'unset_color_identity_override',
				'include_color',
				'exclude_color',
			]) {
				expect(byName.has(name)).toBe(true);
			}
		});
	});

	it('adds, updates, moves and removes cards with compact board-card summaries', async () => {
		await withMcpClient(
			async client => {
				const added = (await callToolJson(client, 'add_card', {
					board: 'mainboard',
					cardId: CARD_ID,
					deck: DECK_REF,
					finish: 'foil',
					quantity: 1,
					usePrefPrinting: false,
				})) as { autoBracket: number; card: Record<string, unknown> };
				expect(added.autoBracket).toBe(2);
				expect(added.card['boardType']).toBe('mainboard');
				expect((added.card['card'] as Record<string, unknown>)['name']).toBe(deckCardAdd.card.card.name);
				expect((added.card['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

				const updated = (await callToolJson(client, 'update_card', {
					board: 'mainboard',
					cardId: CARD_ID,
					deck: DECK_REF,
					finish: 'nonFoil',
					quantity: 4,
				})) as { autoBracket: number; card: Record<string, unknown> };
				expect(updated.card['name']).toBe(deckCardUpdate.card.name);
				expect(updated.card['card_faces']).toBeUndefined();

				const removed = await callToolJson(client, 'remove_card', {
					board: 'mainboard',
					cardId: CARD_ID,
					deck: DECK_REF,
				});
				expect(removed).toEqual(deckCardRemoval);

				const moved = (await callToolJson(client, 'move_card', {
					cardId: CARD_ID,
					deck: DECK_REF,
					quantity: 1,
					source: 'mainboard',
					target: 'sideboard',
				})) as Record<string, unknown>;
				expect((moved['targetDeckCard'] as Record<string, unknown>)['boardType']).toBe('sideboard');
				expect((moved['targetDeckCard'] as Record<string, unknown>)['card']).toMatchObject({
					name: deckCardMove.targetDeckCard.card.name,
				});
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('sets commanders, companion, finish, edition and cheapest printings', async () => {
		await withMcpClient(
			async client => {
				const commanders = (await callToolJson(client, 'set_commanders', {
					commanderCardId: CARD_ID,
					deck: DECK_REF,
				})) as { deck: Record<string, unknown> };
				expect(commanders.deck['description']).toBeUndefined();
				expect(commanders.deck['publicId']).toBeTypeOf('string');

				const companion = (await callToolJson(client, 'set_companion', {
					cardId: CARD_ID,
					deck: DECK_REF,
				})) as Record<string, unknown>;
				expect(companion['boardType']).toBe('companions');
				expect((companion['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();

				const unset = (await callToolJson(client, 'unset_companion', { deck: DECK_REF })) as Record<
					string,
					unknown
				>;
				expect(unset['success']).toBe(true);

				const finish = await callToolJson(client, 'set_finish', {
					cardId: CARD_ID,
					deck: DECK_REF,
					finish: 'foil',
				});
				expect(finish).toEqual(deckCardFinish);

				const edition = (await callToolJson(client, 'set_edition', {
					cardId: CARD_ID,
					deck: DECK_REF,
					finish: 'foil',
					newEditionCardId: CARD_ID,
				})) as Record<string, unknown>;
				expect((edition['card'] as Record<string, unknown>)['card_faces']).toBeUndefined();
				expect(edition['finish']).toBeTypeOf('string');

				const cheapest = (await callToolJson(client, 'use_cheapest', { deck: DECK_REF })) as Record<
					string,
					unknown
				>;
				expect(cheapest['success']).toBe(true);

				const cheapestCard = (await callToolJson(client, 'use_cheapest_card', {
					cardId: CARD_ID,
					deck: DECK_REF,
				})) as Record<string, unknown>;
				expect(cheapestCard['name']).toBe(deckCardCheapest.name);
				expect(cheapestCard['card_faces']).toBeUndefined();

				const preferred = (await callToolJson(client, 'use_preferred', { deck: DECK_REF })) as Record<
					string,
					unknown
				>;
				expect(preferred['success']).toBe(true);
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('toggles every override and color-identity membership', async () => {
		await withMcpClient(
			async client => {
				const calls = await Promise.all([
					callToolJson(client, 'set_cmc_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'unset_cmc_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'set_mana_cost_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'unset_mana_cost_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'set_primary_type_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'unset_primary_type_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'set_color_identity_override', {
						cardId: CARD_ID,
						colors: ['U'],
						deck: DECK_REF,
					}),
					callToolJson(client, 'unset_color_identity_override', { cardId: CARD_ID, deck: DECK_REF }),
					callToolJson(client, 'include_color', { deck: DECK_REF, uniqueCardId: 'EgDRZ' }),
					callToolJson(client, 'exclude_color', { deck: DECK_REF, uniqueCardId: 'EgDRZ' }),
				]);
				for (const result of calls) {
					expect((result as Record<string, unknown>)['success']).toBe(true);
				}
			},
			createApi({ auth: TEST_AUTH }),
			true
		);
	});

	it('rejects card mutations without a session', async () => {
		await withMcpClient(async client => {
			const response = await callToolText(client, 'add_card', {
				board: 'mainboard',
				cardId: CARD_ID,
				deck: DECK_REF,
				quantity: 1,
			});
			expect(response.isError).toBe(true);
			expect(response.content).toContain('MOXFIELD_AUTH_FILE');
		});
	});
});
