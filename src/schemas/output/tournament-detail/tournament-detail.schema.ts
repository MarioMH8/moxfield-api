import { z } from 'zod';

import { TournamentParticipantSchema } from '../tournament-participant';
import { TournamentSchema } from '../tournament';

const TournamentDetailSchema = z.strictObject({
	...TournamentSchema.shape,
	decks: z.array(TournamentParticipantSchema),
});

export default TournamentDetailSchema;
