import {
	cardTagNames,
	cardTagRenameResult,
	cardTags,
	cardTagsDeleted,
	deckBracket,
	deckBulkEditResult,
	deckCardAdd,
	deckCardEdition,
	deckCardFinish,
	deckCardMove,
	deckCardRemoval,
	deckCardUpdate,
	deckCommanders,
	deckEdhrec,
	deckUpdateResult,
	recentTagsCards,
	recentTagsDeck,
} from '@test/fixtures';
import { without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import {
	CardTagNamesSchema,
	CardTagPageSchema,
	CardTagRenameResultSchema,
	CardTagSchema,
	DeckBracketSchema,
	DeckBulkEditResultSchema,
	DeckCardEditionResultSchema,
	DeckCardFinishResultSchema,
	DeckCardMoveSchema,
	DeckCardMutationSchema,
	DeckCardRemovalSchema,
	DeckCardUpdateResultSchema,
	DeckCommandersSchema,
	DeckEdhrecSchema,
	DeckUpdateResultSchema,
	RecentTagsSchema,
} from './index';

describe('deck response schemas', () => {
	it('parses every recorded card mutation answer', () => {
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
		expect(DeckCardMutationSchema.safeParse(without(deckCardAdd, 'card')).success).toBe(false);
		expect(DeckCardMoveSchema.safeParse(without(deckCardMove, 'sourceQuantity')).success).toBe(false);
		expect(DeckCommandersSchema.safeParse(without(deckCommanders, 'deck')).success).toBe(false);
		expect(DeckEdhrecSchema.safeParse(without(deckEdhrec, 'recs')).success).toBe(false);
	});

	it('accepts the empty answer the overrides and the colour calls promise', () => {
		expect(DeckCardRemovalSchema.safeParse({}).success).toBe(true);
	});

	it('parses the edit fixtures and rejects them when a required field is gone', () => {
		expect(DeckUpdateResultSchema.safeParse(deckUpdateResult).success).toBe(true);
		expect(DeckBulkEditResultSchema.safeParse(deckBulkEditResult).success).toBe(true);

		expect(DeckUpdateResultSchema.safeParse(without(deckUpdateResult, 'exportId')).success).toBe(false);
		expect(DeckBulkEditResultSchema.safeParse(without(deckBulkEditResult, 'isSuccessful')).success).toBe(false);
	});
});

describe('deck tag response schemas', () => {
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
