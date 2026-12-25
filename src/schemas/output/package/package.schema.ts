import { DeckSearchItemSchema } from '../deck-search-item';

/**
 * One Moxfield package. Packages are decks with `format: "package"`, so the
 * payload has the same fields as a deck search item.
 */
const PackageSchema = DeckSearchItemSchema.extend({});

export default PackageSchema;
