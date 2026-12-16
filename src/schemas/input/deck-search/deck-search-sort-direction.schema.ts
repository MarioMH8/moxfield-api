import { z } from 'zod';

const DeckSearchSortDirectionSchema = z.enum(['ascending', 'descending']);

export default DeckSearchSortDirectionSchema;
