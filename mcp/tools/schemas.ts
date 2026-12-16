import { z } from 'zod';

import type { BoardTypeType } from '../../src';

const boardTypes = [
	'attractions',
	'commanders',
	'companions',
	'contraptions',
	'mainboard',
	'maybeboard',
	'partners',
	'planes',
	'schemes',
	'sideboard',
	'signatureSpells',
	'stickers',
	'tokens',
] as const satisfies readonly BoardTypeType[];

const paginationFields = {
	pageNumber: z.number().int().positive().optional().describe('1-based page number.'),
	pageSize: z.number().int().min(1).max(100).optional().describe('Page size, between 1 and 100.'),
};

const projectionFields = {
	detail: z
		.enum(['summary', 'full'])
		.optional()
		.describe('Use "full" to return the raw payload instead of the compact summary.'),
	fields: z
		.array(z.string().min(1))
		.optional()
		.describe('Top-level fields to keep from the raw payload, overriding the default summary.'),
};

const boardTypeSchema = z.enum(boardTypes);
const visibilitySchema = z.enum(['unlisted', 'private', 'public', 'deleted']);
const finishSchema = z.enum(['nonFoil', 'foil', 'etched', 'glossy']);
const colorIdentitySchema = z.enum(['W', 'U', 'B', 'R', 'G']);
const deckReferenceSchema = z.object({
	id: z.string().trim().min(1).describe('Internal deck id.'),
	publicId: z.string().trim().min(1).describe('Public deck id sent in X-Public-Deck-ID.'),
	version: z.number().int().nonnegative().describe('Deck version sent in X-Deck-Version.'),
});

export {
	boardTypes,
	boardTypeSchema,
	colorIdentitySchema,
	deckReferenceSchema,
	finishSchema,
	paginationFields,
	projectionFields,
	visibilitySchema,
};
