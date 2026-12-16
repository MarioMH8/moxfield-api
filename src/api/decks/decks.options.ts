import type { BoardTypeType, ColorIdentityType, FinishType, PrintCardType, VisibilityType } from '../../schema/types';
import type { PaginationOptions } from '../pagination.options';

type LibrarySearchOptions = PaginationOptions;

/**
 * The handle every card mutation sends: the internal `id` that goes in the
 * path, the `publicId` Moxfield expects in `X-Public-Deck-ID` and the
 * `version` it expects in `X-Deck-Version`. All three are what
 * `deckList.findById()` returns for the deck, so a caller that just read the
 * deck already has them.
 */
interface DeckReference {
	id: string;
	publicId: string;
	version: number;
}

/**
 *Body of `decks.addCard()`: the card and how many copies to add.
 */
interface DeckCardAddOptions {
	/**
	 *Printing id of the card, not its `uniqueCardId`.
	 */
	cardId: string;
	/**
	 *Finish of the copies; Moxfield keeps the card's default when omitted.
	 */
	finish?: FinishType | undefined;
	/**
	 *Copies to add, 1–99.
	 */
	quantity: number;
	/**
	 *Resolve the card with the viewer's preferred printing (default: `true`).
	 */
	usePrefPrinting?: boolean | undefined;
}

/**
 * Body of `decks.updateCard()`: the fields of a board card that can be
 * rewritten. An `undefined` field is left out of the payload; `null` in
 * `cmcOverride`, `manaCostOverride` or `colorIdentityOverride` clears the
 * override instead of clearing the field.
 */
interface DeckCardUpdateOptions {
	cmcOverride?: null | number | undefined;
	colorIdentityOverride?: ColorIdentityType[] | null | undefined;
	finish?: FinishType | undefined;
	isAlter?: boolean | undefined;
	isFoil?: boolean | undefined;
	isProxy?: boolean | undefined;
	manaCostOverride?: null | string | undefined;
	quantity?: number | undefined;
	useCmcOverride?: boolean | undefined;
	useColorIdentityOverride?: boolean | undefined;
	useManaCostOverride?: boolean | undefined;
}

/**
 *Body of `decks.moveCard()`: how many copies travel to the target board.
 */
interface DeckCardMoveOptions {
	/**
	 *Copies to move; the rest stay on the source board.
	 */
	quantity: number;
	/**
	 *Printing data the source board keeps; omitted, Moxfield derives it.
	 */
	sourcePrintingData?: PrintCardType[] | undefined;
	/**
	 *Printing data the target board receives; omitted, Moxfield derives it.
	 */
	targetPrintingData?: PrintCardType[] | undefined;
}

/**
 * Body of `decks.setCommanders()`. Every id is a printing id, and at least one
 * of `commanderCardId` and `partnerCardId` is required: the endpoint replaces
 * the commander board instead of patching it.
 */
interface DeckCommandersOptions {
	/**
	 *Printing id of the commander.
	 */
	commanderCardId?: string | undefined;
	/**
	 *Signature spell of the commander, for oathbreaker decks.
	 */
	commanderSignatureSpellCardId?: string | undefined;
	/**
	 *Printing id of the partner commander.
	 */
	partnerCardId?: string | undefined;
	/**
	 *Signature spell of the partner, for oathbreaker decks.
	 */
	partnerSignatureSpellCardId?: string | undefined;
}

/**
 * Body of `decks.setEdition()`: the printing the board card switches to and
 * the finish the copies keep.
 */
interface DeckCardEditionOptions {
	/**
	 *Finish of the copies; omitted, Moxfield keeps the card's default.
	 */
	finish?: FinishType | undefined;
	/**
	 *Keep the alter flag of the printing.
	 */
	isAlter?: boolean | undefined;
	/**
	 *Printing id of the new edition, not its `uniqueCardId`.
	 */
	newEditionCardId: string;
}

/**
 *Affiliate whose prices `useCheapest()` reads; Moxfield picks its default.
 */
interface DeckCheapestOptions {
	pricingProvider?: string | undefined;
}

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

/**
 * Body of `decks.edhrec()`: what to skip, whose list to ask for and the
 * affiliate whose prices Moxfield shows next to each suggestion.
 */
interface DeckEdhrecOptions {
	/**
	 *Leave the land recommendations out.
	 */
	excludeLands?: boolean | undefined;
	/**
	 *Ask for the viewer's own recommendations (`/edhrec/for-user`).
	 */
	forUser?: boolean | undefined;
	/**
	 *Affiliate whose prices Moxfield shows next to the suggestions.
	 */
	pricingProvider?: string | undefined;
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

interface DeckBracketOptions {
	/**
	 * Keep Moxfield from using brackets when it computes the deck bracket.
	 */
	ignoreBrackets?: boolean | undefined;
	/**
	 * Bracket the deck declares, 1–5. Omitted, Moxfield keeps its calculated one.
	 */
	userBracket?: number | undefined;
}

interface DeckCardTagsOptions {
	/**
	 *Tags the card carries, in the form Moxfield stores them: `#tag` for a deck
	 *tag and `#!tag` for a global one. An empty list clears every tag.
	 */
	tags: string[];
}

interface DeckUpdateOptions {
	/**
	 *Allow other users to clone the primer of the deck.
	 */
	allowPrimerClone?: boolean | undefined;
	/**
	 *Enable comments on the deck page.
	 */
	areCommentsEnabled?: boolean | undefined;
	/**
	 *Clear the commander board while updating the deck.
	 */
	clearCommanders?: boolean | undefined;
	/**
	 *Internal id of the folder that holds the deck; `null` leaves it unfiled.
	 */
	deckFolderId?: null | string | undefined;
	/**
	 *Description shown under the deck name; an empty string clears it.
	 */
	description: string;
	/**
	 *Format of the deck, as Moxfield names it (`commander`, `modern`, ...).
	 */
	format: string;
	/**
	 *Hub names the deck belongs to.
	 */
	hubs?: string[] | undefined;
	/**
	 *Ignore the bracket Moxfield derives from the decklist.
	 */
	ignoreBrackets?: boolean | undefined;
	/**
	 *Printing id of the card shown as the deck thumbnail; `null` clears it.
	 */
	mainCardId?: null | string | undefined;
	/**
	 *Show the back face of the main card.
	 */
	mainCardIdIsBackFace?: boolean | undefined;
	/**
	 *Deck name; trimmed and required.
	 */
	name: string;
	/**
	 *Internal id of the set the deck belongs to; `null` clears it.
	 */
	setId?: null | string | undefined;
	/**
	 *Bracket the owner picked, 1–5; omitted leaves Moxfield's automatic bracket.
	 */
	userBracket?: null | number | undefined;
	/**
	 *Who can see the deck.
	 */
	visibility: VisibilityType;
}

interface DeckSaveBoardsOptions {
	/**
	 *Whether the bulk editor may resolve a card to more than one printing.
	 */
	allowMultiplePrintings?: boolean | undefined;
	/**
	 *Decklist text keyed by board, exactly as `decks.bulkEdit()` returns it.
	 * An empty string clears that board.
	 */
	boards: Partial<Record<BoardTypeType, string>>;
	/**
	 *Ignore flavor names when resolving card lines (default: `false`).
	 */
	ignoreFlavorNames?: boolean | undefined;
	/**
	 *Affiliate whose prices Moxfield uses (default: `cardMarket`).
	 */
	pricingProvider?: string | undefined;
	/**
	 *Resolve cards with the viewer's preferred printings (default: `true`).
	 */
	usePrefPrintings?: boolean | undefined;
}

interface DeckViewSettingsOptions {
	/**
	 *How the deck shows card collections (`paper`, `arena`, ...).
	 */
	collectionStyle: string;
	/**
	 *Foil display mode of the deck editor.
	 */
	foilMode: string;
	/**
	 *How the cards are grouped in the deck editor.
	 */
	groupBy: string;
	/**
	 *Ignore the author view settings the deck carries.
	 */
	ignoreAuthorOverrides: boolean;
	/**
	 *Order of the cards in the deck editor.
	 */
	sortBy: string;
	/**
	 *Show mana costs next to the cards.
	 */
	useMana: boolean;
	/**
	 *Show prices next to the cards.
	 */
	usePrice: boolean;
	/**
	 *Show set names next to the cards.
	 */
	useSet: boolean;
	/**
	 *How the deck editor lays out the cards (`table`, `visual`, ...).
	 */
	viewMode: string;
}

interface DeckRemotePreviewOptions {
	/**
	 * Affiliate used to price the preview; Moxfield picks its default when it
	 * is omitted.
	 */
	pricingProvider?: string | undefined;
}

export type {
	DeckBracketOptions,
	DeckCardAddOptions,
	DeckCardEditionOptions,
	DeckCardMoveOptions,
	DeckCardTagsOptions,
	DeckCardUpdateOptions,
	DeckCheapestOptions,
	DeckCloneOptions,
	DeckCommandersOptions,
	DeckCreateOptions,
	DeckEdhrecOptions,
	DeckFoldersOptions,
	DeckImportOptions,
	DeckReference,
	DeckRemotePreviewOptions,
	DeckSaveBoardsOptions,
	DeckUpdateOptions,
	DeckViewSettingsOptions,
	LibrarySearchOptions,
};
