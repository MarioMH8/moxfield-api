import { describe, expect, it } from 'bun:test';

import { requests } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

const BASE = 'https://api2.moxfield.com';
const AUTH = { accessToken: 'token', userId: 'APbWA' };

function calls(): string[] {
	return requests.map(request => `${request.method} ${new URL(request.url).pathname}`);
}

describe('deck organization surface on the strict entrypoint', () => {
	it('drives folders, pins and bookmarks through the strict entrypoint', async () => {
		const api = new StrictMoxfieldApi({ auth: AUTH });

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

		expect(calls()).toEqual([
			`POST /v1/deck-folders`,
			`PUT /v1/deck-folders/folder-01`,
			`POST /v1/deck-folders/folder-01/decks/GoaeQ`,
			`DELETE /v1/deck-folders/folder-01/decks/GoaeQ`,
			`DELETE /v1/deck-folders/folder-01`,
			`POST /decks/pins/GoaeQ`,
			`PUT /decks/pins/order`,
			`DELETE /decks/pins/GoaeQ`,
			`POST /v1/deck-bookmarks/GoaeQ`,
			`DELETE /v1/deck-bookmarks/GoaeQ`,
		]);
		expect(BASE).toBe('https://api2.moxfield.com');
	});
});
