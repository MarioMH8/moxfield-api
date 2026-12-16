import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	DeckCardFilterType,
	DeckCommentRepliesOptions,
	DeckCommentsOptions,
	DeckCommentsSortDirection,
	DeckCommentsType,
	DeckExportFormat,
	DeckHistoryOptions,
	DeckHistoryType,
	DeckListType,
	DeckPrimerType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const MOXFIELD_DECK_URL_PREFIX = 'https://moxfield.com/decks/';
const MOXFIELD_DECK_URL_PREFIX_WWW = 'https://www.moxfield.com/decks/';

const DECK_EXPORT_FORMATS: readonly DeckExportFormat[] = ['full', 'plaintext', 'mtga', 'mtgo'];

const SORT_DIRECTIONS: readonly DeckCommentsSortDirection[] = ['ascending', 'descending'];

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
		const { replyCount, sortDirection } = options;

		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		if (replyCount !== undefined) {
			parameters.set('replyCount', String(replyCount));
		}
		if (sortDirection !== undefined) {
			parameters.set('sortDirection', DeckListApi.sortDirection(sortDirection));
		}

		const url = Query.withParameters(
			`${API_BASE_URL}/v1/decks/all/${encodeURIComponent(publicId)}/comments`,
			parameters
		);
		this.reader.validateInput('deckListComments', { idOrUrl, options });

		return this.reader.json('deckListComments', url, { method: 'GET' });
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
		this.reader.validateInput('deckListExport', { format, idOrUrl });
		const deck = await this.findById(publicId);
		const parameters = new URLSearchParams({ exportId: deck.exportId, format: parsedFormat });

		return this.reader.text(
			`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/export?${parameters.toString()}`,
			{ method: 'GET' }
		);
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
		const parsedQuery = Input.required(query, 'query');
		const parameters = new URLSearchParams({ q: parsedQuery });
		const url = `${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/filter?${parameters.toString()}`;
		this.reader.validateInput('deckListFilter', { idOrUrl, query });

		return this.reader.json('deckListFilter', url, { method: 'GET' });
	}

	async findById(id: string): Promise<DeckListType> {
		const parsed = DeckListApi.deckId(id);
		this.reader.validateInput('deckListFindById', { id });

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
		const { boardFilter } = options;

		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		if (boardFilter !== undefined) {
			parameters.set('boardFilter', boardFilter);
		}

		const url = Query.withParameters(
			`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/history`,
			parameters
		);
		this.reader.validateInput('deckListHistory', { idOrUrl, options });

		return this.reader.json('deckListHistory', url, { method: 'GET' });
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
		this.reader.validateInput('deckListPrimer', { idOrUrl });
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
		const parsedCommentId = Input.required(commentId, 'comment id');

		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		const url = Query.withParameters(
			`${API_BASE_URL}/v1/comments/${encodeURIComponent(parsedCommentId)}/replies`,
			parameters
		);
		this.reader.validateInput('deckListReplies', { commentId, options });

		return this.reader.json('deckListReplies', url, { method: 'GET' });
	}
}

export default DeckListApi;
