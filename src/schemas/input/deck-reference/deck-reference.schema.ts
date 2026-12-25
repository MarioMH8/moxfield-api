import { z } from 'zod';

import { nonEmptyString, nonNegativeInteger } from '../internal';

const DeckReferenceSchema = z.strictObject({
	id: nonEmptyString.describe('Internal deck id from decks.list(); never the publicId or the public URL slug.'),
	publicId: nonEmptyString.describe(
		'Public deck id sent in X-Public-Deck-ID, from decks.list(); never the internal id.'
	),
	version: nonNegativeInteger.describe('Deck version sent in X-Deck-Version.'),
});

export default DeckReferenceSchema;
