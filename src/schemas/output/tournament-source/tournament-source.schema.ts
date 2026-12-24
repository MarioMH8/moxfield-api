import { z } from 'zod';

const TournamentSourceSchema = z.strictObject({
	id: z.string(),
	name: z.string(),
	url: z.url(),
});

export default TournamentSourceSchema;
