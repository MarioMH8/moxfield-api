import { z } from 'zod';

import { CardQueryErrorSchema } from '../card-query-error';
import { CardSearchSchema } from '../card-search';

const CardSearchResultSchema = z.union([CardSearchSchema, CardQueryErrorSchema]);

export default CardSearchResultSchema;
