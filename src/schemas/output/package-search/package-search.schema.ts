import { z } from 'zod';

import { PackageSchema } from '../package';

const PackageSearchSchema = z.strictObject({
	data: z.array(PackageSchema),
	pageNumber: z.number(),
	pageSize: z.number(),
	totalPages: z.number(),
	totalResults: z.number(),
});

export default PackageSearchSchema;
