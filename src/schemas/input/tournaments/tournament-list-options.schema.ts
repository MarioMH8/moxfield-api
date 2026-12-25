import { z } from 'zod';

import { nonNegativeInteger } from '../internal';
import PaginationOptionsSchema from '../pagination/pagination-options.schema';

const TournamentListOptionsSchema = z.strictObject({
	...PaginationOptionsSchema.shape,
	format: z.string().optional().describe('Moxfield format identifier, for example modern or commander.'),
	maxDate: z.string().optional().describe('Upper bound for the tournament date (ISO date).'),
	maxPlayers: nonNegativeInteger.optional().describe('Maximum number of players.'),
	minDate: z.string().optional().describe('Lower bound for the tournament date (ISO date).'),
	minPlayers: nonNegativeInteger.optional().describe('Minimum number of players.'),
});

export default TournamentListOptionsSchema;
