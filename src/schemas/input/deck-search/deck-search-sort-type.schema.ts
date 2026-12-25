import { z } from 'zod';

const DeckSearchSortTypeSchema = z.enum([
	'colors',
	'comments',
	'created',
	'deckBracket',
	'format',
	'likes',
	'updated',
	'views',
]);

export default DeckSearchSortTypeSchema;
