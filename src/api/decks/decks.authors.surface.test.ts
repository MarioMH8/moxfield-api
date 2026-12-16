import { describe, expect, it } from 'bun:test';

import { author, deckAuthorRequests } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

const DECK = { id: 'GoaeQ', publicId: 'oEWXWHM5eEGMmopExLWRCA', version: 1 };

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const ANSWERS: readonly Answer[] = [
	{ body: deckAuthorRequests, method: 'GET', path: '/v2/decks/author-requests' },
	{ body: author, method: 'POST', path: '/v2/decks/GoaeQ/authors/friend/request' },
	{ body: undefined, method: 'POST', path: '/v2/decks/GoaeQ/authors/requests/accept' },
	{ body: undefined, method: 'POST', path: '/v2/decks/GoaeQ/authors/requests/reject' },
	{ body: undefined, method: 'DELETE', path: '/v2/decks/GoaeQ/authors/friend' },
	{ body: undefined, method: 'POST', path: '/v2/decks/GoaeQ/authors-editing-opt-in' },
];

function authorsFetcher(calls: { method: string; path: string }[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		const method = init?.method ?? 'GET';
		calls.push({ method, path: url.pathname });

		const answer = ANSWERS.find(candidate => candidate.method === method && candidate.path === url.pathname);
		if (answer === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}
		if (answer.body === undefined) {
			return Promise.resolve(new Response(undefined, { status: 204 }));
		}

		return Promise.resolve(Response.json(answer.body as Record<string, unknown>));
	}) as typeof fetch;
}

describe('co-author surface on the strict entrypoint', () => {
	it('drives every co-author call through the strict entrypoint', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: authorsFetcher(calls),
		});

		const pending = await api.decks.authorRequests();
		const invited = await api.decks.requestAuthor(DECK, 'friend');
		await api.decks.acceptAuthorRequest('GoaeQ');
		await api.decks.rejectAuthorRequest('GoaeQ');
		await api.decks.removeAuthor(DECK, 'friend');
		await api.decks.allowEditing(DECK);

		expect(pending).toHaveLength(1);
		expect(pending.at(0)?.deck.id).toBe('GoaeQ');
		expect(invited.userName).toBe('friend');
		const called = calls.map(call => `${call.method} ${call.path}`);
		called.sort((left, right) => left.localeCompare(right));
		const expected = ANSWERS.map(answer => `${answer.method} ${answer.path}`);
		expected.sort((left, right) => left.localeCompare(right));
		expect(called).toEqual(expected);
	});
});
