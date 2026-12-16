import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckFolder, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const FOLDERS_URL = `${BASE}/v1/deck-folders`;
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

describe('DecksApi.createFolder', () => {
	it('creates a folder with the trimmed name and parses the answer', async () => {
		const folder = await authenticated.createFolder('  Commander  ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(FOLDERS_URL);
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual({ name: 'Commander' });
		expect(folder.id).toBe('folder-01');
		expect(folder.name).toBe('Commander');
		expect(deckFolder.id).toBe('folder-01');
	});

	it('rejects a blank name before sending the request', async () => {
		const error = await captureError(() => authenticated.createFolder(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('name must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.createFolder('Commander'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const folder = await strict.createFolder('Commander');

		expect(folder.id).toBe('folder-01');
	});
});

describe('DecksApi.updateFolder', () => {
	it('renames a folder and parses the answer', async () => {
		const folder = await authenticated.updateFolder('folder-01', 'Commander/Precons');

		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${FOLDERS_URL}/folder-01`);
		expect(await requests.at(0)?.json()).toEqual({ name: 'Commander/Precons' });
		expect(folder.id).toBe('folder-01');
	});

	it('rejects blank ids and names before sending', async () => {
		const idError = await captureError(() => authenticated.updateFolder(' ', 'Commander'));
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('folderId must not be empty');

		const nameError = await captureError(() => authenticated.updateFolder('folder-01', ''));
		expect(nameError).toBeInstanceOf(TypeError);
		expect((nameError as TypeError).message).toBe('name must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const folder = await strict.updateFolder('folder-01', 'Commander');

		expect(folder.name).toBe('Commander');
	});
});

describe('DecksApi.deleteFolder', () => {
	it('deletes the folder with no body', async () => {
		await authenticated.deleteFolder('folder-01');

		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(`${FOLDERS_URL}/folder-01`);
	});

	it('rejects a blank id before sending', async () => {
		const error = await captureError(() => authenticated.deleteFolder(' '));
		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.deleteFolder('folder-01')).toBeUndefined();
	});
});

describe('DecksApi folder deck assignment', () => {
	it('adds and removes a deck from a folder', async () => {
		await authenticated.addDeckToFolder('folder-01', 'GoaeQ');
		await authenticated.removeDeckFromFolder('folder-01', 'GoaeQ');

		expect(requests).toHaveLength(2);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${FOLDERS_URL}/folder-01/decks/GoaeQ`);
		expect(requests.at(1)?.method).toBe('DELETE');
		expect(requestedUrl(1).href).toBe(`${FOLDERS_URL}/folder-01/decks/GoaeQ`);
	});

	it('rejects blank ids before sending', async () => {
		const folderError = await captureError(() => authenticated.addDeckToFolder(' ', 'GoaeQ'));
		expect(folderError).toBeInstanceOf(TypeError);
		expect((folderError as TypeError).message).toBe('folderId must not be empty');

		const deckError = await captureError(() => authenticated.removeDeckFromFolder('folder-01', ''));
		expect(deckError).toBeInstanceOf(TypeError);
		expect((deckError as TypeError).message).toBe('deckId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError for both calls without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.addDeckToFolder('folder-01', 'GoaeQ')),
			captureError(() => api.removeDeckFromFolder('folder-01', 'GoaeQ')),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(
			http.post(`${FOLDERS_URL}/folder-01/decks/GoaeQ`, () => new HttpResponse('unauthorized', { status: 401 }))
		);

		const error = await captureError(() => authenticated.addDeckToFolder('folder-01', 'GoaeQ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('accepts the empty answers on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.addDeckToFolder('folder-01', 'GoaeQ');
		await strict.removeDeckFromFolder('folder-01', 'GoaeQ');
		expect(requests).toHaveLength(2);
	});
});
