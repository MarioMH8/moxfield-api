import { z } from 'zod';
import { createZodFetcher } from 'zod-fetch';

import type { FetcherType } from '../../fetcher';
import createMoxfieldFetcher, { createMoxfieldTextFetcher } from '../../fetcher';
import type { DeckCardFilterType, DeckCommentsType, DeckHistoryType, DeckListType, DeckPrimerType } from '../../schema';
import {
	BoardTypeSchema,
	DeckCardFilterSchema,
	DeckCommentsSchema,
	DeckHistorySchema,
	DeckListSchema,
	DeckPrimerSchema,
} from '../../schema';
import API_BASE_URL from '../base-url';

const MOXFIELD_DECK_URL_PREFIX = 'https://moxfield.com/decks/';
const MOXFIELD_DECK_URL_PREFIX_WWW = 'https://www.moxfield.com/decks/';
const deckListIdSchema = z.coerce
	.string()
	.describe('DeckList id')
	.transform(value => {
		const parsed = z.url().safeParse(value);
		if (parsed.error) {
			return value;
		}
		const url = parsed.data;
		if (url.startsWith(MOXFIELD_DECK_URL_PREFIX) || url.startsWith(MOXFIELD_DECK_URL_PREFIX_WWW)) {
			const replaced = url.replace(MOXFIELD_DECK_URL_PREFIX, '').replace(MOXFIELD_DECK_URL_PREFIX_WWW, '');
			const split = replaced.split('/');

			// eslint-disable-next-line typescript/non-nullable-type-assertion-style
			return split.at(0) as string;
		}

		return parsed.data;
	});

const DECK_EXPORT_FORMATS = ['full', 'plaintext', 'mtga', 'mtgo'] as const;
const deckExportFormatSchema = z.enum(DECK_EXPORT_FORMATS).describe('Deck export format');
type DeckExportFormat = z.infer<typeof deckExportFormatSchema>;

const SORT_DIRECTIONS = ['ascending', 'descending'] as const;

const paginationOptionsSchema = z.object({
	pageNumber: z.number().int().positive().optional(),
	pageSize: z.number().int().min(1).max(100).optional(),
});

const deckCommentsOptionsSchema = paginationOptionsSchema.extend({
	/**
	 * How many replies each comment carries inline.
	 */
	replyCount: z.number().int().min(0).optional(),
	sortDirection: z.enum(SORT_DIRECTIONS).optional(),
});

const deckCommentRepliesOptionsSchema = paginationOptionsSchema;

const deckHistoryOptionsSchema = paginationOptionsSchema.extend({
	/**
	 * Restrict the history to a single board, for example `mainboard`.
	 */
	boardFilter: BoardTypeSchema.optional(),
});

const commentIdSchema = z.string().trim().min(1, { message: 'comment id must not be empty' });

const deckFilterQuerySchema = z.string().trim().min(1, { message: 'query must not be empty' });

type DeckCommentsOptions = z.input<typeof deckCommentsOptionsSchema>;
type DeckCommentRepliesOptions = z.input<typeof deckCommentRepliesOptionsSchema>;
type DeckHistoryOptions = z.input<typeof deckHistoryOptionsSchema>;

function appendPagination(
	parameters: URLSearchParams,
	options: { pageNumber?: number | undefined; pageSize?: number | undefined }
): void {
	if (options.pageNumber !== undefined) {
		parameters.set('pageNumber', String(options.pageNumber));
	}
	if (options.pageSize !== undefined) {
		parameters.set('pageSize', String(options.pageSize));
	}
}

function withQuery(url: string, parameters: URLSearchParams): string {
	const query = parameters.toString();

	return query === '' ? url : `${url}?${query}`;
}

class DeckListApi {
	private readonly fetchText: ReturnType<typeof createMoxfieldTextFetcher>;

	private readonly fetchWithZod: ReturnType<typeof createZodFetcher>;

	constructor(fetcher: FetcherType = fetch) {
		this.fetchWithZod = createZodFetcher(createMoxfieldFetcher(fetcher));
		this.fetchText = createMoxfieldTextFetcher(fetcher);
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
		const publicId = deckListIdSchema.parse(idOrUrl);
		const { pageNumber, pageSize, replyCount, sortDirection } = deckCommentsOptionsSchema.parse(options);

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });
		if (replyCount !== undefined) {
			parameters.set('replyCount', String(replyCount));
		}
		if (sortDirection !== undefined) {
			parameters.set('sortDirection', sortDirection);
		}

		return this.fetchWithZod(
			DeckCommentsSchema,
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
	 * @throws {MoxfieldError} `404` for an unknown deck or a deck without an export id.
	 */
	async export(idOrUrl: string, format: DeckExportFormat): Promise<string> {
		const publicId = deckListIdSchema.parse(idOrUrl);
		const parsedFormat = deckExportFormatSchema.parse(format);
		const deck = await this.findById(publicId);
		const parameters = new URLSearchParams({ exportId: deck.exportId, format: parsedFormat });

		return this.fetchText(`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/export?${parameters}`, {
			method: 'GET',
		});
	}

	/**
	 * Filters a deck's cards with a Scryfall-style query and returns the matching
	 * card ids. The response is a bare `string[]`, not a paginated page.
	 *
	 * The query is validated client-side because Moxfield answers an empty query
	 * with `400`. Combine the ids with `findById` and each
	 * `boards[board].cards[cardId]` entry to get the deck quantities for the
	 * matching cards.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param query Scryfall-style query, for example `t:creature` or `cmc<=2`.
	 * @throws {MoxfieldError} `404` for an unknown deck.
	 */
	async filter(idOrUrl: string, query: string): Promise<DeckCardFilterType> {
		const publicId = deckListIdSchema.parse(idOrUrl);
		const parsedQuery = deckFilterQuerySchema.parse(query);
		const parameters = new URLSearchParams({ q: parsedQuery });

		return this.fetchWithZod(
			DeckCardFilterSchema,
			`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/filter?${parameters}`,
			{ method: 'GET' }
		);
	}

	async findById(id: string): Promise<DeckListType> {
		const parsed = deckListIdSchema.parse(id);

		return this.fetchWithZod(DeckListSchema, `${API_BASE_URL}/v3/decks/all/${parsed}`, {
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
		const publicId = deckListIdSchema.parse(idOrUrl);
		const { boardFilter, pageNumber, pageSize } = deckHistoryOptionsSchema.parse(options);

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });
		if (boardFilter !== undefined) {
			parameters.set('boardFilter', boardFilter);
		}

		return this.fetchWithZod(
			DeckHistorySchema,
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
		const publicId = deckListIdSchema.parse(idOrUrl);
		const deck = await this.findById(publicId);

		return this.fetchWithZod(DeckPrimerSchema, `${API_BASE_URL}/v1/decks/${encodeURIComponent(deck.id)}/primer`, {
			method: 'GET',
		});
	}

	/**
	 * Fetches one page of replies to a single comment.
	 *
	 * @param commentId Comment id, for example `rKGXb`.
	 * @param options Pagination.
	 * @throws {MoxfieldError} `404` for an unknown comment.
	 */
	async replies(commentId: string, options: DeckCommentRepliesOptions = {}): Promise<DeckCommentsType> {
		const parsedCommentId = commentIdSchema.parse(commentId);
		const { pageNumber, pageSize } = deckCommentRepliesOptionsSchema.parse(options);

		const parameters = new URLSearchParams();
		appendPagination(parameters, { pageNumber, pageSize });

		return this.fetchWithZod(
			DeckCommentsSchema,
			withQuery(`${API_BASE_URL}/v1/comments/${encodeURIComponent(parsedCommentId)}/replies`, parameters),
			{ method: 'GET' }
		);
	}
}

export default DeckListApi;
export type { DeckCommentRepliesOptions, DeckCommentsOptions, DeckExportFormat, DeckHistoryOptions };
