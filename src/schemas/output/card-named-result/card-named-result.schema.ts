import { z } from 'zod';

import { CardSchema } from '../card';
import { CardQueryErrorSchema } from '../card-query-error';

/**
 * Body of `GET /v2/cards/named`. Moxfield answers the card, a `null` body when
 * the fuzzy name resolves to nothing, or a not-found object with HTTP 200 when
 * the name is ambiguous; `CardsApi.named()` turns the last two into
 * `NotFoundMoxfieldError`.
 */
const CardNamedResultSchema = z.union([CardSchema, z.null(), CardQueryErrorSchema]);

export default CardNamedResultSchema;
