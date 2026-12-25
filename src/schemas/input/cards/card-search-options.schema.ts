import { z } from 'zod';

import { positiveInteger } from '../internal';

const CardSearchOptionsSchema = z.strictObject({
	pageNumber: positiveInteger.optional().describe('1-based page number.'),
});

export default CardSearchOptionsSchema;
