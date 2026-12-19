import DeckReferenceSchema from '@lib/schemas/input/deck-reference/deck-reference.schema';
import PaginationOptionsSchema from '@lib/schemas/input/pagination/pagination-options.schema';
import BoardTypeSchema from '@lib/schemas/output/board-type/board-type.schema';
import ColorIdentitySchema from '@lib/schemas/output/color-identity/color-identity.schema';
import FinishSchema from '@lib/schemas/output/finish/finish.schema';
import VisibilitySchema from '@lib/schemas/output/visibility/visibility.schema';
import { z } from 'zod';

const boardTypeSchema = BoardTypeSchema;
const colorIdentitySchema = ColorIdentitySchema;
const deckReferenceSchema = DeckReferenceSchema;
const finishSchema = FinishSchema;
const internalIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Internal deck id: the `id` field from list_my_decks, never their `publicId` or public URL slug.');
const paginationFields = PaginationOptionsSchema.shape;
const publicIdField = z
	.string()
	.trim()
	.min(1)
	.describe(
		'Public deck id: the `publicId` field from list_my_decks or the slug in its public URL, never its internal `id`.'
	);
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
	internalIdField,
	paginationFields,
	projectionFields,
	publicIdField,
	visibilitySchema,
};
