import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { author, deckAuthorRequests, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { AuthorSchema, DeckAuthorRequestsSchema } from '../../schema';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const DECK = { id: 'GoaeQ', publicId: 'oEWXWHM5eEGMmopExLWRCA', version: 1 };
const api = new DecksApi(new JsonReader());
const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};
const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

describe('DecksApi co-authors', () => {
	it('lists the pending author requests', async () => {
		const pending = await authenticated.authorRequests();

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('GET');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/author-requests`);
		expect(pending).toHaveLength(1);
		expect(pending.at(0)?.deck.id).toBe('GoaeQ');
		expect(pending.at(0)?.user.userName).toBe('friend');
	});

	it('requests, accepts and rejects co-authors with the deck id', async () => {
		const invited = await authenticated.requestAuthor(DECK, 'friend');
		await authenticated.acceptAuthorRequest('GoaeQ');
		await authenticated.rejectAuthorRequest('GoaeQ');

		expect(requests).toHaveLength(3);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/GoaeQ/authors/friend/request`);
		expect(requests.at(0)?.headers.get('x-public-deck-id')).toBe('oEWXWHM5eEGMmopExLWRCA');
		expect(requests.at(0)?.headers.get('x-deck-version')).toBe('1');
		expect(requests.at(1)?.method).toBe('POST');
		expect(requestedUrl(1).href).toBe(`${BASE}/v2/decks/GoaeQ/authors/requests/accept`);
		expect(requests.at(2)?.method).toBe('POST');
		expect(requestedUrl(2).href).toBe(`${BASE}/v2/decks/GoaeQ/authors/requests/reject`);
		expect(invited.userName).toBe('friend');
	});

	it('removes a co-author and allows editing with the deck headers', async () => {
		await authenticated.removeAuthor(DECK, 'friend');
		await authenticated.allowEditing(DECK);

		expect(requests).toHaveLength(2);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/GoaeQ/authors/friend`);
		expect(requests.at(0)?.headers.get('x-public-deck-id')).toBe('oEWXWHM5eEGMmopExLWRCA');
		expect(requests.at(1)?.method).toBe('POST');
		expect(requestedUrl(1).href).toBe(`${BASE}/v2/decks/GoaeQ/authors-editing-opt-in`);
		expect(requests.at(1)?.headers.get('x-deck-version')).toBe('1');
	});

	it('rejects blank ids and names before sending the request', async () => {
		const accept = await captureError(() => authenticated.acceptAuthorRequest(' '));
		expect(accept).toBeInstanceOf(TypeError);
		expect((accept as TypeError).message).toBe('internalId must not be empty');

		const reject = await captureError(() => authenticated.rejectAuthorRequest(''));
		expect(reject).toBeInstanceOf(TypeError);

		const remove = await captureError(() => authenticated.removeAuthor(DECK, ' '));
		expect(remove).toBeInstanceOf(TypeError);
		expect((remove as TypeError).message).toBe('username must not be empty');

		const invite = await captureError(() => authenticated.requestAuthor(DECK, ''));
		expect(invite).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.requestAuthor(DECK, 'friend')),
			captureError(() => api.acceptAuthorRequest('GoaeQ')),
			captureError(() => api.rejectAuthorRequest('GoaeQ')),
			captureError(() => api.removeAuthor(DECK, 'friend')),
			captureError(() => api.allowEditing(DECK)),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the requests read answers 401', async () => {
		network.use(
			http.get(`${BASE}/v2/decks/author-requests`, () => new HttpResponse('unauthorized', { status: 401 }))
		);

		const error = await captureError(() => api.authorRequests());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(
			http.post(
				`${BASE}/v2/decks/GoaeQ/authors/friend/request`,
				() => new HttpResponse('unauthorized', { status: 401 })
			)
		);

		const error = await captureError(() => authenticated.requestAuthor(DECK, 'friend'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixtures on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const pending = await strict.authorRequests();
		const invited = await strict.requestAuthor(DECK, 'friend');
		await strict.acceptAuthorRequest('GoaeQ');
		await strict.rejectAuthorRequest('GoaeQ');
		await strict.removeAuthor(DECK, 'friend');
		await strict.allowEditing(DECK);

		expect(DeckAuthorRequestsSchema.safeParse(deckAuthorRequests).success).toBe(true);
		expect(AuthorSchema.safeParse(author).success).toBe(true);
		expect(pending).toHaveLength(1);
		expect(invited.userName).toBe('friend');
	});
});
