import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	BoardTypeType,
	DeckCardFilterType,
	DeckCommentsType,
	DeckHistoryType,
	DeckListType,
	DeckPrimerType,
} from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

const MOXFIELD_DECK_URL_PREFIX = 'https://moxfield.com/decks/';
const MOXFIELD_DECK_URL_PREFIX_WWW = 'https://www.moxfield.com/decks/';

const DECK_EXPORT_FORMATS = ['full', 'plaintext', 'mtga', 'mtgo'] as const;
type DeckExportFormat = (typeof DECK_EXPORT_FORMATS)[number];

const SORT_DIRECTIONS = ['ascending', 'descending'] as const;
type DeckCommentsSortDirection = (typeof SORT_DIRECTIONS)[number];

interface DeckCommentsOptions {
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
	/**
	 * How many replies each comment carries inline.
	 */
	replyCount?: number | undefined;
	sortDirection?: DeckCommentsSortDirection | undefined;
}

interface DeckCommentRepliesOptions {
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
}

interface DeckHistoryOptions {
	/**
	 * Restrict the history to a single board, for example `mainboard`.
	 */
	boardFilter?: BoardTypeType | undefined;
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
}

function appendPagination(
	parameters: URLSearchParams,
	options: { pageNumber?: number | undefined; pageSize?: number | undefined }
): void {
	if (options.pageNumber !== undefined) {
		parameters.set('pageNumber', String(Pagination.pageNumber(options.pageNumber)));
	}
	if (options.pageSize !== undefined) {
		parameters.set('pageSize', String(Pagination.pageSize(options.pageSize)));
	}
}

function withQuery(url: string, parameters: URLSearchParams): string {
	const query = parameters.toString();

	return query === '' ? url : `${url}?${query}`;
}

class DeckListApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Turns a public deck id or a Moxfield deck URL into the public id. Anything
	 * that is not a URL pointing at `/decks/` is forwarded unchanged.
	 */
	private static deckId(value: string): string {
		if (!URL.canParse(value)) {
			return value;
		}

		const prefix = [MOXFIELD_DECK_URL_PREFIX, MOXFIELD_DECK_URL_PREFIX_WWW].find(candidate =>
			value.startsWith(candidate)
		);
		if (prefix === undefined) {
			return value;
		}

		return value.slice(prefix.length).split('/', 1).at(0) ?? value;
	}

	private static exportFormat(format: DeckExportFormat): DeckExportFormat {
		if (!DECK_EXPORT_FORMATS.includes(format)) {
			throw new TypeError(`format must be one of ${DECK_EXPORT_FORMATS.join(', ')}`);
		}

		return format;
	}

	private static required(value: string, name: string): string {
		const trimmed = value.trim();
		if (trimmed === '') {
			throw new TypeError(`${name} must not be empty`);
		}

		return trimmed;
	}

	private static sortDirection(direction: DeckCommentsSortDirection): DeckCommentsSortDirection {
		if (!SORT_DIRECTIONS.includes(direction)) {
			throw new TypeError(`sortDirection must be one of ${SORT_DIRECTIONS.join(', ')}`);
		}

		return direction;
	}

	/**
	 * Fetches one page of a deck's comments.
	 *
	 * Accepts a public deck id or a Moxfield deck URL, like `findById`.
	 * `replyCount` controls how many replies each comment carries inline; those
	 * embedded replies omit their own `replies` array. Use `replies` to page
	 * through every reply of a single comment.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param options Pagination, inline reply count and sort direction.
	 * @throws {MoxfieldError} `404` for an unknown deck.
	 */
	async comments(idOrUrl: string, options: DeckCommentsOptions = {}): Promise<DeckCommentsType> {
		const publicId = DeckListApi.deckId(idOrUrl);
		const { pageNumber, pageSize, replyCount, sortDirection } = options;

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });
		if (replyCount !== undefined) {
			parameters.set('replyCount', String(replyCount));
		}
		if (sortDirection !== undefined) {
			parameters.set('sortDirection', DeckListApi.sortDirection(sortDirection));
		}

		return this.reader.json(
			'deckListComments',
			withQuery(`${API_BASE_URL}/v1/decks/all/${encodeURIComponent(publicId)}/comments`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Exports a deck as text in one of Moxfield's built-in formats.
	 *
	 * Accepts a public deck id or a Moxfield deck URL, like `findById`. The deck is
	 * resolved first because the export endpoint needs the deck's `exportId`, so
	 * each call costs two requests. The raw `text/plain` body is returned verbatim.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param format `full`, `plaintext`, `mtga` or `mtgo`.
	 * @throws {TypeError} When the format is not one of the supported ones.
	 * @throws {MoxfieldError} `404` for an unknown deck or a deck without an export id.
	 */
	async export(idOrUrl: string, format: DeckExportFormat): Promise<string> {
		const publicId = DeckListApi.deckId(idOrUrl);
		const parsedFormat = DeckListApi.exportFormat(format);
		const deck = await this.findById(publicId);
		const parameters = new URLSearchParams({ exportId: deck.exportId, format: parsedFormat });

		return this.reader.text(`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/export?${parameters}`, {
			method: 'GET',
		});
	}

	/**
	 * Filters a deck's cards with a Scryfall-style query and returns the matching
	 * card ids. The response is a bare `string[]`, not a paginated page.
	 *
	 * The query is checked client-side because Moxfield answers an empty query
	 * with `400`. Combine the ids with `findById` and each
	 * `boards[board].cards[cardId]` entry to get the deck quantities for the
	 * matching cards.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param query Scryfall-style query, for example `t:creature` or `cmc<=2`.
	 * @throws {TypeError} When the query is empty.
	 * @throws {MoxfieldError} `404` for an unknown deck.
	 */
	async filter(idOrUrl: string, query: string): Promise<DeckCardFilterType> {
		const publicId = DeckListApi.deckId(idOrUrl);
		const parsedQuery = DeckListApi.required(query, 'query');
		const parameters = new URLSearchParams({ q: parsedQuery });

		return this.reader.json(
			'deckListFilter',
			`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/filter?${parameters}`,
			{ method: 'GET' }
		);
	}

	async findById(id: string): Promise<DeckListType> {
		const parsed = DeckListApi.deckId(id);

		return this.reader.json('deckListFindById', `${API_BASE_URL}/v3/decks/all/${parsed}`, {
			method: 'GET',
		});
	}

	/**
	 * Fetches one page of a deck's change history: card additions and removals
	 * with their board, full card metadata and timestamp.
	 *
	 * Accepts a public deck id or a Moxfield deck URL, like `findById`.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param options Pagination and optional `boardFilter` (for example `mainboard`).
	 * @throws {MoxfieldError} `404` for an unknown deck.
	 */
	async history(idOrUrl: string, options: DeckHistoryOptions = {}): Promise<DeckHistoryType> {
		const publicId = DeckListApi.deckId(idOrUrl);
		const { boardFilter, pageNumber, pageSize } = options;

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });
		if (boardFilter !== undefined) {
			parameters.set('boardFilter', boardFilter);
		}

		return this.reader.json(
			'deckListHistory',
			withQuery(`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/history`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Fetches a deck's primer (the long-form markdown written by the author).
	 *
	 * Accepts a public deck id or a Moxfield deck URL, like `findById`, but the
	 * primer endpoint is keyed by the deck's **internal** id (`DeckListType.id`).
	 * The deck is resolved first to read that id, so each call costs two requests.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @throws {MoxfieldError} `404` for an unknown deck.
	 */
	async primer(idOrUrl: string): Promise<DeckPrimerType> {
		const publicId = DeckListApi.deckId(idOrUrl);
		const deck = await this.findById(publicId);

		return this.reader.json('deckListPrimer', `${API_BASE_URL}/v1/decks/${encodeURIComponent(deck.id)}/primer`, {
			method: 'GET',
		});
	}

	/**
	 * Fetches one page of replies to a single comment.
	 *
	 * @param commentId Comment id, for example `rKGXb`.
	 * @param options Pagination.
	 * @throws {TypeError} When the comment id is empty.
	 * @throws {MoxfieldError} `404` for an unknown comment.
	 */
	async replies(commentId: string, options: DeckCommentRepliesOptions = {}): Promise<DeckCommentsType> {
		const parsedCommentId = DeckListApi.required(commentId, 'comment id');
		const { pageNumber, pageSize } = options;

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });

		return this.reader.json(
			'deckListReplies',
			withQuery(`${API_BASE_URL}/v1/comments/${encodeURIComponent(parsedCommentId)}/replies`, parameters),
			{ method: 'GET' }
		);
	}
}

export type {
	DeckCommentRepliesOptions,
	DeckCommentsOptions,
	DeckCommentsSortDirection,
	DeckExportFormat,
	DeckHistoryOptions,
};
export default DeckListApi;
