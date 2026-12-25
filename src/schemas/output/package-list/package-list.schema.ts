import { z } from 'zod';

import { PackageSchema } from '../package';

const PackageListSchema = z.strictObject({
	liked: z.array(PackageSchema),
	owned: z.array(PackageSchema),
	pinnedPackageIds: z.array(z.string()),
});

export default PackageListSchema;
