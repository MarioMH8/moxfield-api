import { z } from 'zod';

import { DeckSearchItemSchema } from '../deck-search-item';

const TournamentParticipantSchema = z.strictObject({
	deck: DeckSearchItemSchema.nullish(),
	draws: z.number().nullish(),
	losses: z.number().nullish(),
	playerName: z.string(),
	rank: z.number().nullish(),
	wins: z.number().nullish(),
});

export default TournamentParticipantSchema;
