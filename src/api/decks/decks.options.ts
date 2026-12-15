import type { VisibilityType } from '../../schema/types';
import type { PaginationOptions } from '../pagination.options';

type LibrarySearchOptions = PaginationOptions;

interface DeckCloneOptions {
	/**
	 *Copy the primer into the clone.
	 */
	includePrimer?: boolean | undefined;
	/**
	 *Copy the author tags into the clone.
	 */
	includeTags?: boolean | undefined;
	/**
	 *Name of the clone; trimmed and required.
	 */
	name: string;
}

interface DeckCreateOptions {
	/**
	 *Printing id of the commander, not its `uniqueCardId`.
	 */
	commanderCardId?: string | undefined;
	/**
	 *Signature spell printing of the commander, for oathbreaker decks.
	 */
	commanderSignatureSpellCardId?: string | undefined;
	/**
	 *Folder that receives the deck.
	 */
	deckFolderId?: string | undefined;
	/**
	 *Moxfield format identifier, for example `commander` or `modern`.
	 */
	format: string;
	/**
	 *Decklist text imported into the new deck.
	 */
	importText?: string | undefined;
	mainboard?: string | undefined;
	maybeboard?: string | undefined;
	/**
	 *Name of the new deck; trimmed and required.
	 */
	name: string;
	partnerCardId?: string | undefined;
	partnerSignatureSpellCardId?: string | undefined;
	pricingProvider?: string | undefined;
	setId?: string | undefined;
	sideboard?: string | undefined;
	usePrefPrintings?: boolean | undefined;
	visibility: VisibilityType;
}

interface DeckFoldersOptions extends PaginationOptions {
	/**
	 * Case-insensitive substring match on the folder name, not an exact name:
	 * `Comm` matches `Commander` and `Commander/Precons`.
	 */
	filter?: string | undefined;
}

interface DeckImportOptions {
	/**
	 *Affiliate used to price the imported cards.
	 */
	pricingProvider?: string | undefined;
	/**
	 *Replace every board instead of appending to it (default: `false`).
	 */
	replaceAll?: boolean | undefined;
	/**
	 *Resolve the cards with the viewer's preferred printings (default: `true`).
	 */
	usePrefPrintings?: boolean | undefined;
}

interface DeckRemotePreviewOptions {
	/**
	 * Affiliate used to price the preview; Moxfield picks its default when it
	 * is omitted.
	 */
	pricingProvider?: string | undefined;
}

export type {
	DeckCloneOptions,
	DeckCreateOptions,
	DeckFoldersOptions,
	DeckImportOptions,
	DeckRemotePreviewOptions,
	LibrarySearchOptions,
};
