import { describe, expect, it } from 'bun:test';

import {
	DeckCreateOptionsSchema,
	DeckListSchema,
	DeckReferenceSchema,
	PaginationOptionsSchema,
	VisibilitySchema,
} from './schemas';

describe('moxfield-api/schemas entrypoint', () => {
	it('exports representative input and output schemas', () => {
		expect(
			DeckCreateOptionsSchema.safeParse({ format: 'commander', name: 'Deck', visibility: 'public' }).success
		).toBe(true);
		expect(DeckReferenceSchema.safeParse({ id: 'deck', publicId: 'deck', version: 0 }).success).toBe(true);
		expect(PaginationOptionsSchema.safeParse({ pageNumber: 1 }).success).toBe(true);
		expect(VisibilitySchema.safeParse('private').success).toBe(true);
		expect(DeckListSchema).toBeDefined();
	});
});
