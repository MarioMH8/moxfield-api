import { z } from 'zod';

/**
 * Answer of `PUT /v2/decks/{id}/cards/{cardId}/tags`: the full list of tags
 * the card now carries. Moxfield writes a tag with a `#` prefix and a global
 * tag with `#!`, and returns them in that same form.
 */
const CardTagNamesSchema = z.array(z.string());

export default CardTagNamesSchema;
