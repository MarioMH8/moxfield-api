import { DeckReferenceSchema, PaginationOptionsSchema } from '@lib/schemas/input';
import { BoardTypeSchema, ColorIdentitySchema, FinishSchema, VisibilitySchema } from '@lib/schemas/output';
import { z } from 'zod';

const boardTypeSchema = BoardTypeSchema;
const colorIdentitySchema = ColorIdentitySchema;
const deckReferenceSchema = DeckReferenceSchema;
const finishSchema = FinishSchema;
const paginationFields = PaginationOptionsSchema.shape;
const visibilitySchema = VisibilitySchema;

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

export {
	boardTypeSchema,
	colorIdentitySchema,
	deckReferenceSchema,
	finishSchema,
	paginationFields,
	projectionFields,
	visibilitySchema,
};
