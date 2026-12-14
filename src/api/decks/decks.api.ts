import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	BookmarksType,
	DeckBulkEditType,
	DeckCreateType,
	DeckFolderListType,
	DeckImportType,
	DeckListType,
	DeckOverviewType,
	DeckRemotePreviewType,
	DeckSearchType,
	DeckViewerType,
	PersonalDeckSearchType,
	VisibilityType,
} from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

interface LibrarySearchOptions {
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
}

const LIBRARY_SEARCH_PATH = {
	bookmarked: '/v1/decks/bookmarked/search',
	followed: '/v2/decks/followed/search',
	liked: '/v2/decks/liked/search',
	personal: '/v2/decks/personal/search',
} as const;

type LibrarySearchKind = keyof typeof LIBRARY_SEARCH_PATH;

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

interface DeckFoldersOptions {
	/**
	 * Case-insensitive substring match on the folder name, not an exact name:
	 * `Comm` matches `Commander` and `Commander/Precons`.
	 */
	filter?: string | undefined;
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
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

/**
 * Query of both import endpoints: the file endpoint reads its options from the
 * query string, and `usePrefPrintings` is sent explicitly because Moxfield
 * defaults it to off.
 */
function deckImportParameters(options: DeckImportOptions): URLSearchParams {
	const parameters = new URLSearchParams();
	const pricingProvider = options.pricingProvider?.trim();
	if (pricingProvider !== undefined && pricingProvider !== '') {
		parameters.set('pricingProvider', pricingProvider);
	}
	if (options.replaceAll !== undefined) {
		parameters.set('replaceAll', String(options.replaceAll));
	}
	parameters.set('usePrefPrintings', String(options.usePrefPrintings ?? true));

	return parameters;
}

/**
 * A deck or user identifier travels in the path, so it is trimmed and encoded
 * once here: a blank one would silently reach an endpoint that cannot answer.
 */
function pathIdentifier(value: string, label: string): string {
	const trimmed = value.trim();
	if (trimmed === '') {
		throw new TypeError(`${label} must not be empty`);
	}

	return encodeURIComponent(trimmed);
}

/**
 * A required body field: an empty one would create a deck Moxfield cannot
 * name or validate, so it fails here before the request leaves.
 */
function requiredText(value: string, label: string): string {
	const trimmed = value.trim();
	if (trimmed === '') {
		throw new TypeError(`${label} must not be empty`);
	}

	return trimmed;
}

/**
 * Every optional text field Moxfield accepts when it creates a deck. An
 * `undefined` one is left out of the payload instead of serialized as `null`,
 * which Moxfield rejects for the card ids.
 */
const CREATE_OPTIONAL_TEXT_FIELDS = [
	'commanderCardId',
	'partnerCardId',
	'commanderSignatureSpellCardId',
	'partnerSignatureSpellCardId',
	'importText',
	'mainboard',
	'sideboard',
	'maybeboard',
	'pricingProvider',
	'setId',
	'deckFolderId',
] as const;

function deckCreatePayload(options: DeckCreateOptions): string {
	const payload: Record<string, unknown> = {
		format: requiredText(options.format, 'format'),
		name: requiredText(options.name, 'name'),
		visibility: requiredText(options.visibility, 'visibility'),
	};

	for (const field of CREATE_OPTIONAL_TEXT_FIELDS) {
		const value = options[field]?.trim();
		if (value !== undefined && value !== '') {
			payload[field] = options[field];
		}
	}
	if (options.usePrefPrintings !== undefined) {
		payload['usePrefPrintings'] = options.usePrefPrintings;
	}

	return JSON.stringify(payload);
}

class DecksApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Lists the bookmark lists (Moxfield calls them "lists") that contain one
	 * deck (`GET /v2/decks/all/{internalId}/bookmarks`), one page at a time.
	 * `internalId` is the internal `decks[].id` from `decks.list()`, not
	 * `decks[].publicId`.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async bookmarks(internalId: string): Promise<BookmarksType> {
		return this.reader.json(
			'decksBookmarks',
			`${API_BASE_URL}/v2/decks/all/${pathIdentifier(internalId, 'internalId')}/bookmarks`,
			{ method: 'GET' }
		);
	}

	/**
	 * Reads the bulk edit view of one deck (`GET /v2/decks/{publicId}/bulk-edit`).
	 * `boards` maps each board type to its decklist text, exactly what the bulk
	 * edit textarea shows, and the flags choose how the editor resolves
	 * printings. `publicId` is `decks[].publicId` from `decks.list()`, not the
	 * internal `id`.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async bulkEdit(publicId: string): Promise<DeckBulkEditType> {
		return this.reader.json(
			'decksBulkEdit',
			`${API_BASE_URL}/v2/decks/${pathIdentifier(publicId, 'publicId')}/bulk-edit`,
			{ method: 'GET' }
		);
	}

	/**
	 * Clones a public deck into the signed-in account
	 * (`POST /v2/decks/{publicId}/clone`). `publicId` is the id in the deck
	 * URL, the same one `deckList.findById()` takes, and the clone gets the
	 * `name` the caller passes. The answer is the full new deck, as
	 * `deckList.findById()` would return it.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async clone(publicId: string, options: DeckCloneOptions): Promise<DeckListType> {
		this.requireSession('clone');

		return this.reader.json(
			'decksClone',
			`${API_BASE_URL}/v2/decks/${pathIdentifier(publicId, 'publicId')}/clone`,
			{
				body: JSON.stringify({
					includePrimer: options.includePrimer ?? false,
					includeTags: options.includeTags ?? false,
					name: requiredText(options.name, 'name'),
				}),
				headers: { 'Content-Type': 'application/json' },
				method: 'POST',
			}
		);
	}

	/**
	 * Creates a deck for the signed-in account (`POST /v3/decks`) and reports
	 * the id of the new deck, how many cards it imported and the lines it could
	 * not resolve. The body mirrors the deck editor: the required `name`,
	 * `format` and `visibility`, plus the commander, folders, pricing provider
	 * and the initial decklist text. Optional fields left `undefined` are not
	 * sent at all.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async create(options: DeckCreateOptions): Promise<DeckCreateType> {
		this.requireSession('create');

		return this.reader.json('decksCreate', `${API_BASE_URL}/v3/decks`, {
			body: deckCreatePayload(options),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Lists one page of the folders of the signed-in user's deck library
	 * (`GET /v1/deck-folders`), with the same pagination metadata as the other
	 * paginated helpers.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`. `name` is the full path, so a nested
	 * folder reads `Commander/Precons`, exactly like `decks.list()` reports it
	 * on the deck.
	 */
	async folders(options: DeckFoldersOptions = {}): Promise<DeckFolderListType> {
		const { filter, pageNumber, pageSize } = options;

		const parameters = new URLSearchParams();
		const trimmedFilter = filter?.trim();
		if (trimmedFilter !== undefined && trimmedFilter !== '') {
			parameters.set('filter', trimmedFilter);
		}
		if (pageNumber !== undefined) {
			parameters.set('pageNumber', String(Pagination.pageNumber(pageNumber)));
		}
		if (pageSize !== undefined) {
			parameters.set('pageSize', String(Pagination.pageSize(pageSize)));
		}

		const query = parameters.toString();
		const url = `${API_BASE_URL}/v1/deck-folders${query === '' ? '' : `?${query}`}`;

		return this.reader.json('decksFolders', url, { method: 'GET' });
	}

	/**
	 * Imports a decklist file (`.txt`, `.dek`, …) into an existing deck
	 * (`POST /v3/decks/{id}/import-file`). Unlike `importText()`, the body is
	 * `multipart/form-data` with the file under the `file` field, and the
	 * options travel as query parameters. `internalId` is the internal
	 * `decks[].id` from `decks.list()`, not the `publicId`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async importFile(internalId: string, file: Blob, options: DeckImportOptions = {}): Promise<DeckImportType> {
		this.requireSession('importFile');

		const form = new FormData();
		form.append('file', file);

		const query = deckImportParameters(options).toString();

		return this.reader.json(
			'decksImportFile',
			`${API_BASE_URL}/v3/decks/${pathIdentifier(internalId, 'internalId')}/import-file${query === '' ? '' : `?${query}`}`,
			{ body: form, method: 'POST' }
		);
	}

	/**
	 * Imports decklist text into an existing deck
	 * (`POST /v3/decks/{id}/import`): the same text the bulk edit textarea
	 * holds, one card per line. `internalId` is the internal `decks[].id` from
	 * `decks.list()`, not the `publicId`. The answer is the deck after the
	 * import, so the caller does not need a second read.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async importText(internalId: string, importText: string, options: DeckImportOptions = {}): Promise<DeckImportType> {
		this.requireSession('importText');
		requiredText(importText, 'importText');

		const payload: Record<string, unknown> = {
			importText,
			replaceAll: options.replaceAll ?? false,
			usePrefPrintings: options.usePrefPrintings ?? true,
		};
		const pricingProvider = options.pricingProvider?.trim();
		if (pricingProvider !== undefined && pricingProvider !== '') {
			payload['pricingProvider'] = pricingProvider;
		}

		return this.reader.json(
			'decksImportText',
			`${API_BASE_URL}/v3/decks/${pathIdentifier(internalId, 'internalId')}/import`,
			{
				body: JSON.stringify(payload),
				headers: { 'Content-Type': 'application/json' },
				method: 'POST',
			}
		);
	}

	/**
	 * Fetches every deck in the signed-in user's library, including private and
	 * unlisted decks that an anonymous request cannot see.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`. The response also carries the pinned deck
	 * ids, which reference the internal `decks[].id`, not `decks[].publicId`.
	 */
	async list(): Promise<DeckOverviewType> {
		return this.reader.json('decksList', `${API_BASE_URL}/v3/decks`, { method: 'GET' });
	}

	/**
	 * Previews a deck hosted on a site Moxfield can import from
	 * (`POST /v2/decks/remote-preview`), typically Archidekt. It reads the
	 * remote deck and returns its decklist text per board, its commander, the
	 * provider it came from and the lines Moxfield could not resolve; nothing
	 * is created, so it works without a session. Moxfield answers `400` for an
	 * unsupported host or a moxfield.com URL.
	 */
	async remotePreview(remoteUrl: string, options: DeckRemotePreviewOptions = {}): Promise<DeckRemotePreviewType> {
		const payload: Record<string, unknown> = { remoteUrl: requiredText(remoteUrl, 'remoteUrl') };
		const pricingProvider = options.pricingProvider?.trim();
		if (pricingProvider !== undefined && pricingProvider !== '') {
			payload['pricingProvider'] = pricingProvider;
		}

		return this.reader.json('decksRemotePreview', `${API_BASE_URL}/v2/decks/remote-preview`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Runs the personal search of the decks the signed-in account bookmarked
	 * (`GET /v1/decks/bookmarked/search`). The result is a normal deck search
	 * page: the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchBookmarked(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		return this.reader.json('decksSearchBookmarked', this.librarySearchUrl('bookmarked', options), {
			method: 'GET',
		});
	}

	/**
	 * Runs the personal search of the decks the signed-in account follows
	 * (`GET /v2/decks/followed/search`). The result is a normal deck search
	 * page: the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchFollowed(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		return this.reader.json('decksSearchFollowed', this.librarySearchUrl('followed', options), {
			method: 'GET',
		});
	}

	/**
	 * Runs the personal search of the decks the signed-in account liked
	 * (`GET /v2/decks/liked/search`). The result is a normal deck search page:
	 * the same items and the same pagination metadata.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchLiked(options: LibrarySearchOptions = {}): Promise<DeckSearchType> {
		return this.reader.json('decksSearchLiked', this.librarySearchUrl('liked', options), { method: 'GET' });
	}

	/**
	 * Runs the personal search over the decks of the signed-in account
	 * (`GET /v2/decks/personal/search`). Unlike `decks.list()`, it is a search
	 * page; unlike the other personal searches, each item also carries the
	 * `folder` the deck lives in.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async searchPersonal(options: LibrarySearchOptions = {}): Promise<PersonalDeckSearchType> {
		return this.reader.json('decksSearchPersonal', this.librarySearchUrl('personal', options), {
			method: 'GET',
		});
	}

	/**
	 * Reads the signed-in viewer's state for one deck
	 * (`GET /v2/decks/all/{publicId}/viewer`): whether it owns, liked, pinned and
	 * bookmarked the deck, plus the passive `tags`, `preferredPrintings` and
	 * `collection` maps the deck page reads. `publicId` is `decks[].publicId`
	 * from `decks.list()`, the same id `deckList.findById()` takes.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async viewer(publicId: string): Promise<DeckViewerType> {
		return this.reader.json(
			'decksViewer',
			`${API_BASE_URL}/v2/decks/all/${pathIdentifier(publicId, 'publicId')}/viewer`,
			{ method: 'GET' }
		);
	}

	/**
	 * The four personal search endpoints only differ in their path, so they
	 * share the pagination handling here.
	 */
	private librarySearchUrl(kind: LibrarySearchKind, options: LibrarySearchOptions): string {
		const parameters = new URLSearchParams();
		if (options.pageNumber !== undefined) {
			parameters.set('pageNumber', String(Pagination.pageNumber(options.pageNumber)));
		}
		if (options.pageSize !== undefined) {
			parameters.set('pageSize', String(Pagination.pageSize(options.pageSize)));
		}

		const query = parameters.toString();

		return `${API_BASE_URL}${LIBRARY_SEARCH_PATH[kind]}${query === '' ? '' : `?${query}`}`;
	}

	/**
	 * The session every mutating method needs. A missing one fails here,
	 * before any request, instead of turning into an anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`decks.${method}() needs a session`);
		}
	}
}

export type {
	DeckCloneOptions,
	DeckCreateOptions,
	DeckFoldersOptions,
	DeckImportOptions,
	DeckRemotePreviewOptions,
	LibrarySearchOptions,
};
export default DecksApi;
