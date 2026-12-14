import type { ResponseReader } from '../../reader/response-reader.type';
import type { DeckFolderListType, DeckOverviewType } from '../../schema/types';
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
}

export type { DeckFoldersOptions };
export default DecksApi;
