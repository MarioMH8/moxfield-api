import { z } from 'zod';

import { pageSize, positiveInteger } from '../internal';

const PaginationOptionsSchema = z.strictObject({
	pageNumber: positiveInteger.optional().describe('1-based page number.'),
	pageSize: pageSize.optional().describe('Page size, between 1 and 100.'),
});

export default PaginationOptionsSchema;
