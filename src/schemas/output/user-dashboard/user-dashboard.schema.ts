import { z } from 'zod';

import { DeckSearchSchema } from '../deck-search';

/** Dashboard feed of the signed-in user. */
const UserDashboardSchema = z.strictObject({
	followingDecks: DeckSearchSchema,
} );

export default UserDashboardSchema;
