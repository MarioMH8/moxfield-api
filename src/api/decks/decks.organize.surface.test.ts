import { describe, expect, it } from 'bun:test';

import { deckFolder } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const ANSWERS: readonly Answer[] = [
	{ body: deckFolder, method: 'POST', path: '/v1/deck-folders' },
	{ body: undefined, method: 'DELETE', path: '/v1/deck-folders/folder-01' },
	{ body: deckFolder, method: 'PUT', path: '/v1/deck-folders/folder-01' },
	{ body: undefined, method: 'POST', path: '/v1/deck-folders/folder-01/decks/GoaeQ' },
	{ body: undefined, method: 'DELETE', path: '/v1/deck-folders/folder-01/decks/GoaeQ' },
	{ body: undefined, method: 'POST', path: '/decks/pins/GoaeQ' },
	{ body: undefined, method: 'DELETE', path: '/decks/pins/GoaeQ' },
	{ body: undefined, method: 'PUT', path: '/decks/pins/order' },
	{ body: undefined, method: 'POST', path: '/v1/deck-bookmarks/GoaeQ' },
	{ body: undefined, method: 'DELETE', path: '/v1/deck-bookmarks/GoaeQ' },
];

function organizeFetcher(calls: { method: string; path: string }[]): typeof fetch {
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

describe('deck organization surface on the strict entrypoint', () => {
	it('drives folders, pins and bookmarks through the strict entrypoint', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: organizeFetcher(calls),
		});

		const folder = await api.decks.createFolder('Commander');
		expect(folder.id).toBe('folder-01');
		await api.decks.updateFolder('folder-01', 'Commander/Precons');
		await api.decks.addDeckToFolder('folder-01', 'GoaeQ');
		await api.decks.removeDeckFromFolder('folder-01', 'GoaeQ');
		await api.decks.deleteFolder('folder-01');
		await api.decks.pin('GoaeQ');
		await api.decks.reorderPins(['GoaeQ', 'deck-02']);
		await api.decks.unpin('GoaeQ');
		await api.decks.bookmark('GoaeQ');
		await api.decks.unbookmark('GoaeQ');

		const called = calls.map(call => `${call.method} ${call.path}`);
		called.sort((left, right) => left.localeCompare(right));
		const expected = ANSWERS.map(answer => `${answer.method} ${answer.path}`);
		expected.sort((left, right) => left.localeCompare(right));
		expect(called).toEqual(expected);
	});
});
