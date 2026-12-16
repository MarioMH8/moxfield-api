import { z } from 'zod';

/**
 * The signed-in viewer's state for one deck: whether it owns, liked, pinned and
 * bookmarked it, plus the per-card maps the deck page reads. The three maps are
 * passed through untyped: Moxfield keys them by card and the library does not
 * interpret their values.
 */
const DeckViewerSchema = z.strictObject({
	collection: z.record(z.string(), z.unknown()),
	isBookmarked: z.boolean(),
	isLiked: z.boolean(),
	isOwner: z.boolean(),
	isPinned: z.boolean(),
	preferredPrintings: z.record(z.string(), z.unknown()),
	tags: z.record(z.string(), z.unknown()),
});

export default DeckViewerSchema;
