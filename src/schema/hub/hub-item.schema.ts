import { z } from 'zod';

import { testStrict } from '../../helpers';

const HubItemSchema = z.object({
	createdAtUtc: z.coerce.date(),
	description: z.string(),
	id: z.number(),
	lastUpdatedAtUtc: z.coerce.date(),
	name: z.string(),
	showsInDeckList: z.boolean(),
});

export default testStrict(HubItemSchema);
