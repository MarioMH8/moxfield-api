import { describe, expect, it } from 'bun:test';

import { deckSearchItem } from '../../../test/fixtures';
import DeckSearchItemSchema from './deck-search-item.schema';

describe('DeckSearchItemSchema', () => {
	it('parses a live search item without matchedCards or matchTypes', () => {
		const result = DeckSearchItemSchema.safeParse(deckSearchItem);

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.matchedCards).toBeUndefined();
			expect(result.data.matchTypes).toBeUndefined();
		}
	});

	it('still parses matchedCards and matchTypes when the API sends them', () => {
		const result = DeckSearchItemSchema.safeParse({
			...deckSearchItem,
			matchedCards: [{ name: 'Sol Ring' }],
			matchTypes: ['card'],
		});

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.matchedCards).toEqual([{ name: 'Sol Ring' }]);
			expect(result.data.matchTypes).toEqual(['card']);
		}
	});
});
