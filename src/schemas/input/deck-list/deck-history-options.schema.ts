import { z } from 'zod';

import BoardTypeSchema from '../../output/board-type/board-type.schema';
import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const DeckHistoryOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	boardFilter: BoardTypeSchema.optional().describe('Restrict the history to a single board, for example mainboard.'),
});

export default DeckHistoryOptionsSchema;
