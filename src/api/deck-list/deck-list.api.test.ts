import { afterAll, beforeEach, describe, expect, it } from 'bun:test';

import { NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../../error';
import StrictReader from '../../reader/strict.reader';
import type { DeckCardFilterType, DeckCommentsType, DeckHistoryType, DeckListType, DeckPrimerType } from '../../schema';
import {
	DeckCardFilterSchema,
	DeckCommentSchema,
	DeckCommentsSchema,
	DeckHistoryItemSchema,
	DeckHistorySchema,
	DeckPrimerSchema,
} from '../../schema';
import type { DeckExportFormat } from './deck-list.api';
import commentsPayload from './fixtures/comments.json';
import filterPayload from './fixtures/filter.json';
import historyPayload from './fixtures/history.json';
import primerPayload from './fixtures/primer.json';
import repliesPayload from './fixtures/replies.json';

// eslint-disable-next-line unicorn/no-unnecessary-global-this
const originalFetch = globalThis.fetch;
const EXPORT_ID = '0f7b6d9a-2c4e-4b1a-9f3d-8e5c7a1b2d4f';
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';
const INTERNAL_ID = 'GoaeQ';
const COMMENT_ID = 'rKGXb';

const state = {
	deckExportId: EXPORT_ID,
	findByIdCalls: [] as string[],
	nextResponse: (): Response => {
		throw new Error('unexpected request');
	},
	requestedUrls: [] as string[],
};

// eslint-disable-next-line unicorn/no-global-object-property-assignment
globalThis.fetch = ((input: RequestInfo | URL) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	state.requestedUrls.push(url);

	return Promise.resolve(state.nextResponse());
}) as typeof fetch;

const { default: DeckListApiClass } = await import('./deck-list.api');

const api = new DeckListApiClass(new StrictReader());

const originalFindById = api.findById.bind(api);

function resetState(): void {
	state.requestedUrls.length = 0;
	state.findByIdCalls = [];
	state.deckExportId = EXPORT_ID;
	state.nextResponse = () => {
		throw new Error('unexpected request');
	};
	api.findById = originalFindById;
}

function stubDeck(deck: Partial<DeckListType>): void {
	api.findById = (id: string) => {
		state.findByIdCalls.push(id);

		return Promise.resolve(deck as unknown as DeckListType);
	};
}

function requestedUrl(index: number): string {
	const url = state.requestedUrls.at(index);
	if (url === undefined) {
		throw new TypeError(`expected a request URL at index ${String(index)}`);
	}

	return url;
}

function first<T>(values: T[]): T {
	const value = values.at(0);
	if (value === undefined) {
		throw new TypeError('expected a fixture value');
	}

	return value;
}

function textResponse(body: string): Response {
	return new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8' },
		status: 200,
	});
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

describe('DeckListApi.export', () => {
	beforeEach(() => {
		resetState();
		stubDeck({ exportId: state.deckExportId });
	});

	afterAll(() => {
		// eslint-disable-next-line unicorn/no-global-object-property-assignment
		globalThis.fetch = originalFetch;
	});

	it('returns the raw text body verbatim', async () => {
		const body = '1 Aang, at the Crossroads (TLA) 1\n\nDeck\n1 Island\n\nSideboard\n';
		state.nextResponse = () => textResponse(body);

		const result = await api.export(PUBLIC_ID, 'plaintext');

		expect(result).toBe(body);
		expect(typeof result).toBe('string');
	});

	it('takes the exportId from the resolved deck and sends it with the format', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(PUBLIC_ID, 'mtga');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(state.requestedUrls).toHaveLength(1);
		const url = new URL(requestedUrl(0));
		expect(url.pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
		expect(url.searchParams.get('exportId')).toBe(EXPORT_ID);
		expect(url.searchParams.get('format')).toBe('mtga');
	});

	it('extracts the public id from a deck URL', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(`https://moxfield.com/decks/${PUBLIC_ID}`, 'full');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
		expect(new URL(requestedUrl(0)).searchParams.get('format')).toBe('full');
	});

	it('extracts the public id from a www deck URL with a trailing slug', async () => {
		state.nextResponse = () => textResponse('export body');

		await api.export(`https://www.moxfield.com/decks/${PUBLIC_ID}/my-deck-name`, 'mtgo');

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/export`);
	});

	it('rejects an unsupported format before making any request', async () => {
		const error = await captureError(() => api.export(PUBLIC_ID, 'text' as unknown as DeckExportFormat));

		expect(error).toBeInstanceOf(Error);
		expect(state.requestedUrls).toHaveLength(0);
		expect(state.findByIdCalls).toHaveLength(0);
	});

	it('keeps NotFoundMoxfieldError on 404', async () => {
		state.nextResponse = () => new Response('not found', { status: 404 });

		const error = await captureError(() => api.export(PUBLIC_ID, 'plaintext'));

		expect(error).toBeInstanceOf(NotFoundMoxfieldError);
		expect(error instanceof NotFoundMoxfieldError ? error.status : undefined).toBe(404);
	});

	it('keeps RateLimitedMoxfieldError on 429', async () => {
		state.nextResponse = () => new Response('rate limited', { headers: { 'Retry-After': '0' }, status: 429 });

		const error = await captureError(() => api.export(PUBLIC_ID, 'plaintext'));

		expect(error).toBeInstanceOf(RateLimitedMoxfieldError);
		expect(error instanceof RateLimitedMoxfieldError ? error.retryAfter : undefined).toBe(0);
	}, 10_000);
});

describe('DeckListApi.comments', () => {
	beforeEach(resetState);

	it('builds the comments URL with every option and parses the page', async () => {
		state.nextResponse = () => Response.json(commentsPayload);

		const page: DeckCommentsType = await api.comments(PUBLIC_ID, {
			pageNumber: 1,
			pageSize: 2,
			replyCount: 2,
			sortDirection: 'descending',
		});

		expect(requestedUrl(0)).toBe(
			`https://api2.moxfield.com/v1/decks/all/${PUBLIC_ID}/comments?pageNumber=1&pageSize=2&replyCount=2&sortDirection=descending`
		);
		expect(page.pageNumber).toBe(1);
		expect(page.pageSize).toBe(2);
		expect(page.totalResults).toBe(304);
		expect(page.totalPages).toBe(152);

		const comment = first(page.data);
		expect(comment.id).toBe('rKGXb');
		expect(comment.isEdited).toBe(true);
		expect(comment.replyCount).toBe(5);
		expect(comment.createdAtUtc).toBeInstanceOf(Date);
		expect(comment.lastUpdatedAtUtc).toBeInstanceOf(Date);
		expect(comment.createdByUser.userName).toBe('305bloka');
		expect(comment.replies).toHaveLength(2);
		expect(comment.replies?.[0]?.id).toBe('XQ01A');
		expect(comment.replies?.[0]?.createdAtUtc).toBeInstanceOf(Date);
	});

	it('models inline replies without their own replies array', async () => {
		state.nextResponse = () => Response.json(commentsPayload);

		const page = await api.comments(PUBLIC_ID);

		const reply = first(first(page.data).replies ?? []);
		expect(reply.replyCount).toBe(0);
		expect(reply.replies).toBeUndefined();
	});

	it('omits every optional parameter by default', async () => {
		state.nextResponse = () => Response.json(commentsPayload);

		await api.comments(PUBLIC_ID);

		expect(requestedUrl(0)).toBe(`https://api2.moxfield.com/v1/decks/all/${PUBLIC_ID}/comments`);
	});

	it('accepts a deck URL', async () => {
		state.nextResponse = () => Response.json(commentsPayload);

		await api.comments(`https://moxfield.com/decks/${PUBLIC_ID}/my-deck`);

		expect(new URL(requestedUrl(0)).pathname).toBe(`/v1/decks/all/${PUBLIC_ID}/comments`);
	});

	it('rejects an unknown sort direction without making a request', async () => {
		const error = await captureError(() =>
			api.comments(PUBLIC_ID, { sortDirection: 'newest' as unknown as 'ascending' })
		);

		expect(error).toBeInstanceOf(Error);
		expect(state.requestedUrls).toHaveLength(0);
	});
});

describe('DeckListApi.replies', () => {
	beforeEach(resetState);

	it('requests a comment page of replies and parses it', async () => {
		state.nextResponse = () => Response.json(repliesPayload);

		const page: DeckCommentsType = await api.replies(COMMENT_ID, { pageNumber: 1, pageSize: 2 });

		expect(requestedUrl(0)).toBe(
			`https://api2.moxfield.com/v1/comments/${COMMENT_ID}/replies?pageNumber=1&pageSize=2`
		);
		expect(page.totalResults).toBe(5);
		expect(page.totalPages).toBe(3);

		const reply = first(page.data);
		expect(reply.id).toBe('58ag2');
		expect(reply.text.startsWith(`Haven't had a real update`)).toBe(true);
		expect(reply.createdAtUtc).toBeInstanceOf(Date);
		expect(reply.replies).toEqual([]);
		expect(reply.lastUpdatedAtUtc).toBeInstanceOf(Date);
	});

	it('encodes the comment id in the URL', async () => {
		state.nextResponse = () => Response.json(repliesPayload);

		await api.replies('a b');

		expect(new URL(requestedUrl(0)).pathname).toBe('/v1/comments/a%20b/replies');
	});

	it('rejects an empty comment id without making a request', async () => {
		const error = await captureError(() => api.replies(' '.repeat(3)));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('comment id must not be empty');
		expect(state.requestedUrls).toHaveLength(0);
	});
});

describe('DeckListApi.history', () => {
	beforeEach(resetState);

	it('builds the history URL with pagination and board filter, and parses cards', async () => {
		state.nextResponse = () => Response.json(historyPayload);

		const page: DeckHistoryType = await api.history(PUBLIC_ID, {
			boardFilter: 'mainboard',
			pageNumber: 1,
			pageSize: 2,
		});

		expect(requestedUrl(0)).toBe(
			`https://api2.moxfield.com/v2/decks/all/${PUBLIC_ID}/history?pageNumber=1&pageSize=2&boardFilter=mainboard`
		);
		expect(page.totalResults).toBe(898);
		expect(page.totalPages).toBe(300);

		const entry = first(page.data);
		expect(entry.boardType).toBe('mainboard');
		expect(entry.cardType).toBe('normal');
		expect(entry.quantityDelta).toBe(-1);
		expect(entry.updatedAtUtc).toBeInstanceOf(Date);
		expect(entry.card.name).toBe('Tinybones, Bauble Burglar');
		expect(entry.card.cmc).toBe(2);
		expect(entry.card.scryfall_id).toBe('daf8d5d4-b52d-42c7-aa56-c104a539133c');
		expect(entry.card.prices.usd).toBe(5.6);
	});

	it('omits pagination and board filter by default', async () => {
		state.nextResponse = () => Response.json(historyPayload);

		await api.history(PUBLIC_ID);

		expect(requestedUrl(0)).toBe(`https://api2.moxfield.com/v2/decks/all/${PUBLIC_ID}/history`);
	});

	it('accepts a deck URL', async () => {
		state.nextResponse = () => Response.json(historyPayload);

		await api.history(`https://moxfield.com/decks/${PUBLIC_ID}`);

		expect(new URL(requestedUrl(0)).pathname).toBe(`/v2/decks/all/${PUBLIC_ID}/history`);
	});
});

describe('DeckListApi.filter', () => {
	beforeEach(resetState);

	it('returns the bare array of card ids', async () => {
		state.nextResponse = () => Response.json(filterPayload);

		const ids: DeckCardFilterType = await api.filter(PUBLIC_ID, 't:creature');

		expect(requestedUrl(0)).toBe(`https://api2.moxfield.com/v2/decks/all/${PUBLIC_ID}/filter?q=t%3Acreature`);
		expect(Array.isArray(ids)).toBe(true);
		expect(ids).toHaveLength(10);
		expect(ids).toEqual(filterPayload);
	});

	it('trims the query before sending it', async () => {
		state.nextResponse = () => Response.json(filterPayload);

		await api.filter(PUBLIC_ID, '  t:creature  ');

		expect(new URL(requestedUrl(0)).searchParams.get('q')).toBe('t:creature');
	});

	it('rejects an empty query without making a request', async () => {
		const error = await captureError(() => api.filter(PUBLIC_ID, ' '.repeat(3)));

		expect(error).toBeInstanceOf(Error);
		expect(String(error)).toContain('query must not be empty');
		expect(state.requestedUrls).toHaveLength(0);
	});
});

describe('DeckListApi.primer', () => {
	beforeEach(resetState);

	it('resolves the deck and requests the primer with the internal id', async () => {
		stubDeck({ id: INTERNAL_ID });
		state.nextResponse = () => Response.json(primerPayload);

		const primer: DeckPrimerType = await api.primer(PUBLIC_ID);

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(state.requestedUrls).toHaveLength(1);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v1/decks/${INTERNAL_ID}/primer`);
		expect(new URL(requestedUrl(0)).pathname).not.toContain(PUBLIC_ID);
		expect(primer.content.startsWith('Balance change is done.')).toBe(true);
		expect(primer.lastUpdatedAtUtc).toBeInstanceOf(Date);
		expect(primer.lastUpdatedByUser.userName).toBe('Au57inC');
		expect(primer.lastUpdatedByUser.badges).toEqual(['level-1']);
	});

	it('extracts the public id from a deck URL before resolving it', async () => {
		stubDeck({ id: INTERNAL_ID });
		state.nextResponse = () => Response.json(primerPayload);

		await api.primer(`https://www.moxfield.com/decks/${PUBLIC_ID}/my-deck`);

		expect(state.findByIdCalls).toEqual([PUBLIC_ID]);
		expect(new URL(requestedUrl(0)).pathname).toBe(`/v1/decks/${INTERNAL_ID}/primer`);
	});
});

describe('deck extras schemas', () => {
	it('parses a recorded comments page, including inline replies', () => {
		const result = DeckCommentsSchema.safeParse(commentsPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			const comment = first(result.data.data);
			expect(comment.replies).toHaveLength(2);
			expect(comment.replies?.[1]?.isLiked).toBe(false);
		}
	});

	it('accepts a reply carrying its own replies', () => {
		const comment = first(commentsPayload.data);
		const reply = first(comment.replies);

		const result = DeckCommentSchema.safeParse({ ...comment, replies: [{ ...reply, replies: [reply] }] });

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.replies?.[0]?.replies).toHaveLength(1);
		}
	});

	it('rejects a comment missing a required field', () => {
		const comment = first(commentsPayload.data);
		expect(DeckCommentSchema.safeParse(without(comment, 'text')).success).toBe(false);
	});

	it('rejects a comments page missing a required field', () => {
		expect(DeckCommentsSchema.safeParse(without(commentsPayload, 'totalPages')).success).toBe(false);
	});

	it('parses a recorded replies page', () => {
		const result = DeckCommentsSchema.safeParse(repliesPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(first(result.data.data).replies).toEqual([]);
		}
	});

	it('rejects a reply missing a required field', () => {
		const reply = first(repliesPayload.data);
		expect(DeckCommentSchema.safeParse(without(reply, 'createdAtUtc')).success).toBe(false);
	});

	it('parses a recorded history page with full cards', () => {
		const result = DeckHistorySchema.safeParse(historyPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			const entry = first(result.data.data);
			expect(entry.card.rarity).toBe('rare');
			expect(entry.card.uniqueCardId).toBe('YM4ZX');
		}
	});

	it('rejects a history item missing a required field', () => {
		const entry = first(historyPayload.data);
		expect(DeckHistoryItemSchema.safeParse(without(entry, 'quantityDelta')).success).toBe(false);
	});

	it('rejects a history page missing a required field', () => {
		expect(DeckHistorySchema.safeParse(without(historyPayload, 'data')).success).toBe(false);
	});

	it('parses the filter response as a string array', () => {
		const result = DeckCardFilterSchema.safeParse(filterPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(first(result.data)).toBe('0vOWe');
		}
	});

	it('rejects a filter response with a non-string element', () => {
		expect(DeckCardFilterSchema.safeParse(['0vOWe', 1]).success).toBe(false);
	});

	it('parses a recorded primer', () => {
		const result = DeckPrimerSchema.safeParse(primerPayload);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.content.length).toBeGreaterThan(0);
			expect(result.data.lastUpdatedByUser.displayName).toBe('Au57inC');
		}
	});

	it('rejects a primer missing a required field', () => {
		expect(DeckPrimerSchema.safeParse(without(primerPayload, 'content')).success).toBe(false);
	});
});
