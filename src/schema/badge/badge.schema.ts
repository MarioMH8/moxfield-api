import { z } from 'zod';

import { testStrict } from '../../helpers';

const BadgeSchema = z.object({
	createdAtUtc: z.coerce.date(),
	description: z.string(),
	key: z.string(),
	name: z.string(),
});

export default testStrict(BadgeSchema);
