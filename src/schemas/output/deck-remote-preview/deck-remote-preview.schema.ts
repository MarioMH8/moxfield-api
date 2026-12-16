import { z } from 'zod';

import { FinishSchema } from '../finish';

const RemotePreviewCommanderSchema = z.strictObject({
	cardId: z.string(),
	finish: FinishSchema,
	name: z.string(),
});

const RemotePreviewProviderSchema = z.strictObject({
	deckUrl: z.url(),
	provider: z.string(),
	siteName: z.string(),
	siteUrl: z.url(),
});

/**
 * Answer of `POST /v2/decks/remote-preview`: the deck a remote site (Archidekt,
 * and the other providers Moxfield supports) describes, already flattened into
 * decklist text per board, plus the commander and the provider it came from.
 * `errors` lists the lines that could not be resolved. The response does not
 * create anything, so it works without a session.
 */
const DeckRemotePreviewSchema = z.strictObject({
	attractions: z.string(),
	commander: RemotePreviewCommanderSchema.nullish(),
	errors: z.array(z.string()),
	format: z.string(),
	mainboard: z.string(),
	maybeboard: z.string(),
	name: z.string(),
	provider: RemotePreviewProviderSchema,
	sideboard: z.string(),
	stickers: z.string(),
});

export default DeckRemotePreviewSchema;
