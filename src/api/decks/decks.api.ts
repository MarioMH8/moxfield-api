import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	BookmarksType,
	DeckBulkEditType,
	DeckFolderListType,
	DeckOverviewType,
	DeckViewerType,
} from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

interface DeckFoldersOptions {
	/**
	 * Case-insensitive substring match on the folder name, not an exact name:
	 * `Comm` matches `Commander` and `Commander/Precons`.
	 */
	filter?: string | undefined;
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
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

class DecksApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Lists the bookmark lists (Moxfield calls them "lists") that contain one
	 * deck (`GET /v2/decks/all/{internalId}/bookmarks`). `internalId` is the
	 * internal `decks[].id` from `decks.list()`, not `decks[].publicId`.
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
	 * Reads the editable boards of one deck in the bulk edit view
	 * (`GET /v2/decks/{internalId}/bulk-edit`). `boards` is the same object
	 * `deckList.findById()` exposes, keyed by board type with the cards keyed by
	 * name, so a caller can render or diff the whole deck without opening it.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async bulkEdit(internalId: string): Promise<DeckBulkEditType> {
		return this.reader.json(
			'decksBulkEdit',
			`${API_BASE_URL}/v2/decks/${pathIdentifier(internalId, 'internalId')}/bulk-edit`,
			{ method: 'GET' }
		);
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
	 * Reads what the signed-in viewer may do with one deck
	 * (`GET /v2/decks/all/{publicId}/viewer`): whether it owns the deck, may edit
	 * it and may comment on it. `publicId` is `decks[].publicId` from
	 * `decks.list()`, the same id `deckList.findById()` takes.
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
}

export type { DeckFoldersOptions };
export default DecksApi;
