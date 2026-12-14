import { z } from 'zod';

/**
 * What the signed-in viewer may do with a deck: whether it owns it, may edit it
 * and may comment on it.
 */
const DeckViewerSchema = z.strictObject({
	canComment: z.boolean(),
	canEdit: z.boolean(),
	isOwner: z.boolean(),
});

export default DeckViewerSchema;
