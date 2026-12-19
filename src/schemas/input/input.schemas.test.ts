import { describe, expect, it } from 'bun:test';

import {
	CardLookupOptionsSchema,
	CardScanOptionsSchema,
	DeckBracketOptionsSchema,
	DeckCardAddOptionsSchema,
	DeckCardMoveOptionsSchema,
	DeckCardUpdateOptionsSchema,
	DeckCreateOptionsSchema,
	DeckReferenceSchema,
	DeckSaveBoardsOptionsSchema,
	DeckSearchOptionsSchema,
	DeckSearchTopOptionsSchema,
	DeckUpdateOptionsSchema,
	PaginationOptionsSchema,
} from './index';

describe('input schemas', () => {
	it('accepts valid options and keeps the value untouched', () => {
		const lookup = { collectorNumber: 57, name: 'Sol Ring', set: 'ecc' };
		expect(CardLookupOptionsSchema.parse(lookup)).toEqual(lookup);

		const pagination = { pageNumber: 2, pageSize: 50 };
		expect(PaginationOptionsSchema.parse(pagination)).toEqual(pagination);

		const reference = { id: 'GoaeQ', publicId: 'deck', version: 0 };
		expect(DeckReferenceSchema.parse(reference)).toEqual(reference);
	});

	it('accepts both numeric and string collector numbers', () => {
		expect(CardLookupOptionsSchema.safeParse({ collectorNumber: 57, name: 'Sol Ring' }).success).toBe(true);
		expect(CardLookupOptionsSchema.safeParse({ collectorNumber: '57', name: 'Sol Ring' }).success).toBe(true);
		expect(CardLookupOptionsSchema.safeParse({ collectorNumber: [], name: 'Sol Ring' }).success).toBe(false);
	});

	it('accepts explicit undefined optional fields and rejects null for non-nullable ones', () => {
		expect(PaginationOptionsSchema.safeParse({ pageNumber: undefined }).success).toBe(true);
		// eslint-disable-next-line unicorn/no-null -- optional fields reject explicit null in strict schemas
		expect(CardLookupOptionsSchema.safeParse({ name: 'Sol Ring', set: null }).success).toBe(false);
	});

	it('rejects unknown fields on option objects', () => {
		expect(PaginationOptionsSchema.safeParse({ extra: true, pageNumber: 1 }).success).toBe(false);
		expect(CardLookupOptionsSchema.safeParse({ name: 'Sol Ring', unexpected: 1 }).success).toBe(false);
		expect(DeckCardAddOptionsSchema.safeParse({ cardId: 'abc', extra: 'x', quantity: 1 }).success).toBe(false);
	});

	it('rejects invalid ranges and enums', () => {
		expect(PaginationOptionsSchema.safeParse({ pageNumber: 0 }).success).toBe(false);
		expect(PaginationOptionsSchema.safeParse({ pageNumber: 1.5 }).success).toBe(false);
		expect(PaginationOptionsSchema.safeParse({ pageSize: 101 }).success).toBe(false);
		expect(DeckCardAddOptionsSchema.safeParse({ cardId: 'abc', quantity: 100 }).success).toBe(false);
		expect(DeckCardAddOptionsSchema.safeParse({ cardId: 'abc', finish: 'matte', quantity: 1 }).success).toBe(false);
		expect(DeckBracketOptionsSchema.safeParse({ userBracket: 6 }).success).toBe(false);
		expect(
			DeckCreateOptionsSchema.safeParse({ format: 'commander', name: 'Deck', visibility: 'hidden' }).success
		).toBe(false);
		expect(
			DeckUpdateOptionsSchema.safeParse({
				description: '',
				format: 'modern',
				name: 'Deck',
				userBracket: 0,
				visibility: 'private',
			}).success
		).toBe(false);
	});

	it('rejects invalid positional arguments and unions', () => {
		expect(CardScanOptionsSchema.safeParse({ collectorNumber: true }).success).toBe(false);
		expect(DeckCardMoveOptionsSchema.safeParse({ quantity: 1, sourcePrintingData: [{}] }).success).toBe(false);
		expect(DeckReferenceSchema.safeParse({ id: ' '.repeat(3), publicId: 'deck', version: 0 }).success).toBe(false);
		expect(DeckReferenceSchema.safeParse({ id: 'deck', publicId: 'deck', version: -1 }).success).toBe(false);
		expect(DeckSearchOptionsSchema.safeParse({ sort: 'oldest' }).success).toBe(false);
		expect(DeckSearchTopOptionsSchema.safeParse({ limit: 0 }).success).toBe(false);
		expect(DeckSearchTopOptionsSchema.safeParse({ limit: 10, pageNumber: 1 }).success).toBe(false);
	});

	it('validates nested printing data and partial board records', () => {
		expect(DeckCardUpdateOptionsSchema.safeParse({ finish: 'foil', quantity: 1 }).success).toBe(true);
		expect(
			DeckCardUpdateOptionsSchema.safeParse({
				printingData: [
					{ finish: 'nonFoil', id: 'abc', isAlter: false, isProxy: false, lang: 'en', quantity: 0 },
				],
				quantity: 1,
			}).success
		).toBe(false);
		expect(DeckCardMoveOptionsSchema.safeParse({ quantity: 1 }).success).toBe(true);
		expect(DeckSaveBoardsOptionsSchema.safeParse({ boards: { mainboard: '' } }).success).toBe(true);
		expect(DeckSaveBoardsOptionsSchema.safeParse({ boards: { unknownBoard: '' } }).success).toBe(false);
	});
});
