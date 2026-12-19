import { z } from 'zod';

const HubItemSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	description: z.string(),
	id: z.number(),
	lastUpdatedAtUtc: z.coerce.date(),
	name: z.string(),
	showsInDeckList: z.boolean(),
});

export default HubItemSchema;
