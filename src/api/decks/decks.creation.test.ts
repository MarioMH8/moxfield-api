import { describe, expect, it } from 'bun:test';

import { deckCloned, deckCreated, deckImported, deckRemotePreview } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

/*
 * The whole creation surface on the strict entrypoint, driven by the recorded
 * fixtures: `create()`, `clone()`, `remotePreview()`, `importText()` and
 * `importFile()`. A fixture that stops matching its schema, or an endpoint
 * that stops being wired to its response, fails here before a live mutation
 * would have to touch an account.
 */

const AUTH = { accessToken: 'token', userId: 'APbWA' };

const RESPONSES: ReadonlyMap<string, unknown> = new Map<string, unknown>([
	['/v2/decks/deck-01-public/clone', deckCloned],
	['/v2/decks/remote-preview', deckRemotePreview],
	['/v3/decks', deckCreated],
	['/v3/decks/deck-01/import', deckImported],
	['/v3/decks/deck-01/import-file', deckImported],
]);

function creationFetcher(calls: URL[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		calls.push(url);

		const body = init?.method === 'POST' ? RESPONSES.get(url.pathname) : undefined;
		if (body === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}

		return Promise.resolve(
			Response.json(body as Record<string, unknown>, { headers: { 'content-type': 'application/json' } })
		);
	}) as typeof fetch;
}

describe('deck creation on the strict entrypoint', () => {
	it('validates the whole creation surface', async () => {
		const calls: URL[] = [];
		const api = new StrictMoxfieldApi({ auth: AUTH, fetcher: creationFetcher(calls) });

		const created = await api.decks.create({ format: 'commander', name: 'Deck 06', visibility: 'private' });
		const clone = await api.decks.clone('deck-01-public', { name: 'Clone of Deck 01' });
		const preview = await api.decks.remotePreview('https://archidekt.com/decks/1');
		const importedText = await api.decks.importText('deck-01', '1 Sol Ring');
		const importedFile = await api.decks.importFile('deck-01', new Blob(['1 Sol Ring\n'], { type: 'text/plain' }));

		expect(created.publicId).toBe('deck-06-public');
		expect(clone.publicId).toBe('deck-07-public');
		expect(preview.provider.provider).toBe('archidekt');
		expect(importedText.deck.publicId).toBe('deck-08-public');
		expect(importedFile.deck.publicId).toBe('deck-08-public');
		expect(calls.map(call => call.pathname)).toEqual([
			'/v3/decks',
			'/v2/decks/deck-01-public/clone',
			'/v2/decks/remote-preview',
			'/v3/decks/deck-01/import',
			'/v3/decks/deck-01/import-file',
		]);
	});
});
