import { z } from 'zod';

import TournamentSourceSchema from '../tournament-source/tournament-source.schema';

const TournamentSchema = z.strictObject({
	createdAtUtc: z.coerce.date(),
	format: z.string(),
	id: z.string(),
	lastUpdatedAtUtc: z.coerce.date(),
	mtgoTournamentType: z.string().nullish(),
	name: z.string(),
	playerCount: z.number(),
	source: TournamentSourceSchema.nullish(),
	tournamentSourceUrl: z.url().nullish(),
	when: z.coerce.date(),
});

export default TournamentSchema;
