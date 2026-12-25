import { z } from 'zod';

const DeckSearchSortSchema = z.enum(['mostLiked', 'mostViewed', 'recent']);

export default DeckSearchSortSchema;
