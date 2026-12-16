import { z } from 'zod';

/**
 * The most recent tag names of one card scope, as `GET /v1/cards/tags` and
 * `GET /v1/decks/{id}/tags` return them. The deck builder only reads `data`;
 * the pagination fields are optional because both endpoints page by them but
 * the client ignores the metadata.
 */
const RecentTagsSchema = z.strictObject({
	data: z.array(z.string()),
	pageNumber: z.number().optional(),
	pageSize: z.number().optional(),
	totalPages: z.number().optional(),
	totalResults: z.number().optional(),
});

export default RecentTagsSchema;
