import { z } from 'zod';

const DeckCommentsSortDirectionSchema = z.enum(['ascending', 'descending']);

export default DeckCommentsSortDirectionSchema;
