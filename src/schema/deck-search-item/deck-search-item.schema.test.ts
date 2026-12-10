import { describe, expect, it } from 'bun:test';

import DeckSearchItemSchema from './deck-search-item.schema';

const author = {
	badges: [],
	displayName: 'Mario Menéndez',
	profileImageUrl: 'https://assets.moxfield.net/profile/avatar/default-user.png',
	promos: [],
	userName: 'MarioMH8',
};

const colorPercentages = { black: 0, blue: 100, green: 0, red: 0, white: 0 };

const searchItemWithoutMatchFields = {
	areCommentsEnabled: true,
	authors: [author],
	authorsCanEdit: false,
	autoBracket: 2,
	bookmarkCount: 12,
	bracket: 2,
	colorIdentity: ['U'],
	colorIdentityPercentages: colorPercentages,
	colorPercentages,
	colors: ['U'],
	commanders: [],
	commentCount: 0,
	createdAtUtc: '2026-11-01T12:00:00.000Z',
	createdByUser: author,
	format: 'commander',
	hasPrimer: false,
	hubNames: [],
	id: 'zpF7IZNK1UOUm800YcNa8w',
	ignoreBrackets: false,
	isLegal: true,
	isShared: false,
	lastUpdatedAtUtc: '2026-12-09T08:30:00.000Z',
	likeCount: 3,
	mainboardCount: 99,
	mainCardId: undefined,
	mainCardIdIsBackFace: false,
	mainCardIdIsCardFace: true,
	maybeboardCount: 0,
	name: 'Izzet Spells',
	publicId: 'zpF7IZNK1UOUm800YcNa8w',
	publicUrl: 'https://moxfield.com/decks/zpF7IZNK1UOUm800YcNa8w',
	sfwCommentCount: 0,
	sideboardCount: 0,
	signatureSpells: [],
	userBracket: undefined,
	viewCount: 240,
	visibility: 'public',
};

describe('DeckSearchItemSchema', () => {
	it('parses a live search item without matchedCards or matchTypes', () => {
		const result = DeckSearchItemSchema.safeParse(searchItemWithoutMatchFields);

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.matchedCards).toBeUndefined();
			expect(result.data.matchTypes).toBeUndefined();
		}
	});

	it('still parses matchedCards and matchTypes when the API sends them', () => {
		const result = DeckSearchItemSchema.safeParse({
			...searchItemWithoutMatchFields,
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
