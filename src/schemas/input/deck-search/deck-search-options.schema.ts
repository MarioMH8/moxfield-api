import { z } from 'zod';

import { nonEmptyString, pageSize, positiveInteger } from '../internal';
import DeckSearchSortSchema from './deck-search-sort.schema';
import DeckSearchSortDirectionSchema from './deck-search-sort-direction.schema';
import DeckSearchSortTypeSchema from './deck-search-sort-type.schema';

const DeckSearchOptionsSchema = z.strictObject({
	authorUserNames: z.array(nonEmptyString).optional().describe('Restrict results to these authors.'),
	board: z.string().optional().describe('Restrict results to decks containing the card in the given board.'),
	cardId: z.string().optional().describe('Card id that must be in the deck.'),
	commanderCardId: z.string().optional().describe('Commander card id.'),
	commanderSignatureSpellCardId: z.string().optional().describe('Commander signature spell card id.'),
	companionCardId: z.string().optional().describe('Companion card id.'),
	deckName: z.string().optional().describe('Deck name filter.'),
	filter: z.string().optional().describe('Free-text filter forwarded to Moxfield.'),
	fmt: z.string().optional().describe('Format filter, for example commander.'),
	hubName: z.string().optional().describe('Hub name filter.'),
	includePinned: z.boolean().optional().describe('Whether to include pinned decks.'),
	maxBracket: z.number().int().min(1).max(5).optional().describe('Maximum Commander bracket.'),
	minBracket: z.number().int().min(1).max(5).optional().describe('Minimum Commander bracket.'),
	pageNumber: positiveInteger.optional().describe('1-based page number.'),
	pageSize: pageSize.optional().describe('Page size, between 1 and 100.'),
	partnerCardId: z.string().optional().describe('Partner card id.'),
	partnerSignatureSpellCardId: z.string().optional().describe('Partner signature spell card id.'),
	q: z.string().optional().describe('Alias for deckName: searches by deck name.'),
	sfw: z.boolean().optional().describe('Use the SFW search endpoint (default true).'),
	showIllegal: z.boolean().optional().describe('Include decks illegal in their format.'),
	sort: DeckSearchSortSchema.optional().describe('Convenience sort shorthand.'),
	sortDirection: DeckSearchSortDirectionSchema.optional().describe('Sort direction.'),
	sortType: DeckSearchSortTypeSchema.optional().describe('Sort field.'),
});

export default DeckSearchOptionsSchema;
