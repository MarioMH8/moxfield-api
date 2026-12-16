import { z } from 'zod';

import { nonEmptyString, nonNegativeInteger } from '../internal';

const DeckReferenceSchema = z.strictObject({
	id: nonEmptyString.describe('Internal deck id.'),
	publicId: nonEmptyString.describe('Public deck id sent in X-Public-Deck-ID.'),
	version: nonNegativeInteger.describe('Deck version sent in X-Deck-Version.'),
});

export default DeckReferenceSchema;
