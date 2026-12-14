import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	BookmarksType,
	DeckBulkEditType,
	DeckFolderListType,
	DeckOverviewType,
	DeckSearchType,
	DeckViewerType,
	PersonalDeckSearchType,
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
}

export type { DeckFoldersOptions, LibrarySearchOptions };
export default DecksApi;
