import { describe, expect, it } from 'bun:test';

import { requests } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

const DECK = { id: 'GoaeQ', publicId: 'oEWXWHM5eEGMmopExLWRCA', version: 1 };

function calls(): string[] {
	return requests.map(request => `${request.method} ${new URL(request.url).pathname}`);
}

describe('co-author surface on the strict entrypoint', () => {
	it('drives every co-author call through the strict entrypoint', async () => {
		const api = new StrictMoxfieldApi({ auth: { accessToken: 'token', userId: 'APbWA' } });

		const pending = await api.decks.authorRequests();
		const invited = await api.decks.requestAuthor(DECK, 'friend');
		await api.decks.acceptAuthorRequest('GoaeQ');
		await api.decks.rejectAuthorRequest('GoaeQ');
		await api.decks.removeAuthor(DECK, 'friend');
		await api.decks.allowEditing(DECK);

		expect(pending).toHaveLength(1);
		expect(pending.at(0)?.deck.id).toBe('GoaeQ');
		expect(invited.userName).toBe('friend');
		expect(calls()).toEqual([
			'GET /v2/decks/author-requests',
			'POST /v2/decks/GoaeQ/authors/friend/request',
			'POST /v2/decks/GoaeQ/authors/requests/accept',
			'POST /v2/decks/GoaeQ/authors/requests/reject',
			'DELETE /v2/decks/GoaeQ/authors/friend',
			'POST /v2/decks/GoaeQ/authors-editing-opt-in',
		]);
	});
});
