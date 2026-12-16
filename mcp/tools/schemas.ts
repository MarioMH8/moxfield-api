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

export { boardTypes, boardTypeSchema, paginationFields, projectionFields };
