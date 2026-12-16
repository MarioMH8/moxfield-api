import { z } from 'zod';

import { DeckAuthorRequestSchema } from '../deck-author-request';

const DeckAuthorRequestsSchema = z.array(DeckAuthorRequestSchema);

export default DeckAuthorRequestsSchema;
