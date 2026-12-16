import { cardsNamed, deckEdhrec, deckRemotePreview } from '@test/fixtures';
import { callToolJson, callToolText, withMcpClient } from '@test/mcp';
import network from '@test/setup';
import { BASE, PUBLIC_ID } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

describe('MCP public lookup tools', () => {
	it('registers user, card, commander, EDHREC and remote preview tools as read-only', async () => {
		await withMcpClient(async client => {
			const { tools } = await client.listTools();
			const byName = new Map(tools.map(tool => [tool.name, tool]));
			for (const name of [
				'get_user',
				'search_users',
				'get_top_users',
				'find_cards_by_name',
				'find_first_card_by_name',
				'list_commander_game_changers',
				'list_commander_extra_turns',
				'list_commander_mass_land_denial',
				'preview_remote_deck',
				'get_deck_edhrec',
			]) {
				expect(byName.get(name)?.annotations?.readOnlyHint).toBe(true);
			}
		});
	});

	it('projects users and supports raw and field projections', async () => {
		await withMcpClient(async client => {
			const profile = (await callToolJson(client, 'get_user', { username: 'Au57inC' })) as Record<
				string,
				unknown
			>;
			expect(profile).toMatchObject({ followerCount: 84, userName: 'Au57inC' });
			expect(profile['backgroundImageType']).toBeUndefined();

			const full = (await callToolJson(client, 'get_user', {
				detail: 'full',
				username: 'Au57inC',
			})) as Record<string, unknown>;
			expect(full['backgroundImageType']).toBe('none');

			const search = (await callToolJson(client, 'search_users', { filter: 'aur' })) as {
				data: Record<string, unknown>[];
			};
			expect(search.data[0]).toMatchObject({ userName: 'Aur' });

			const top = (await callToolJson(client, 'get_top_users', {})) as {
				spotlightUser: Record<string, unknown>;
				topFollowedUsers: Record<string, unknown>[];
			};
			expect(top.spotlightUser['userName']).toBe('WizardsOfTheCoast');
			expect(top.topFollowedUsers.length).toBeGreaterThan(0);
		});
	});

	it('projects cards and commander lists compactly', async () => {
		await withMcpClient(async client => {
			const result = (await callToolJson(client, 'find_cards_by_name', { q: 'Kroxa' })) as {
				cards: Record<string, unknown>[];
			};
			expect(result.cards[0]).toMatchObject({ id: 'LGNXZ', name: cardsNamed.cards[0]?.name });
			expect(result.cards[0]?.['card_faces']).toBeUndefined();

			const first = (await callToolJson(client, 'find_first_card_by_name', { q: 'Kroxa' })) as Record<
				string,
				unknown
			>;
			expect(first['id']).toBe('LGNXZ');

			const commanderTools = [
				'list_commander_game_changers',
				'list_commander_extra_turns',
				'list_commander_mass_land_denial',
			];
			const commanderLists = (await Promise.all(
				commanderTools.map(tool => callToolJson(client, tool, {}))
			)) as Record<string, unknown>[][];
			for (const cards of commanderLists) {
				expect(cards.length).toBeGreaterThan(0);
				expect(cards[0]?.['card_faces']).toBeUndefined();
			}
		});
	});

	it('returns null for a missing card name', async () => {
		network.use(http.get(`${BASE}/v3/cards/named`, () => HttpResponse.json({ cards: [] })));
		await withMcpClient(async client => {
			expect(await callToolJson(client, 'find_first_card_by_name', { q: 'Unknown' })).toBeNull();
		});
	});

	it('projects EDHREC recommendations and returns remote previews', async () => {
		await withMcpClient(async client => {
			const edhrec = (await callToolJson(client, 'get_deck_edhrec', { publicDeckId: PUBLIC_ID })) as {
				recs: { card: Record<string, unknown>; score: number; types: string[] }[];
			};
			expect(edhrec.recs[0]?.card['name']).toBe(deckEdhrec.recs[0]?.card.name);
			expect(edhrec.recs[0]?.card['card_faces']).toBeUndefined();
			expect(edhrec.recs[0]?.types).toEqual(deckEdhrec.recs[0]?.info.types);

			const preview = (await callToolJson(client, 'preview_remote_deck', {
				remoteUrl: 'https://archidekt.com/decks/1',
			})) as Record<string, unknown>;
			expect(preview['name']).toBe(deckRemotePreview.name);
			expect(preview['mainboard']).toBe(deckRemotePreview.mainboard);
		});
	});

	it('maps lookup errors to tool errors', async () => {
		network.use(
			http.get(`${BASE}/v1/users/Missing`, () => HttpResponse.json({ error: 'not found' }, { status: 404 }))
		);
		await withMcpClient(async client => {
			const response = await callToolText(client, 'get_user', { username: 'Missing' });
			expect(response.isError).toBe(true);
			expect(response.content).toContain('status 404');
		});
	});
});
