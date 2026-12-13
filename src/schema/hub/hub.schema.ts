import { z } from 'zod';

const HubSchema = z.strictObject({
	description: z.string(),
	name: z.string(),
});

export default HubSchema;
