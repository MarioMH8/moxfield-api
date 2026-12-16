import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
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

describe('DecksApi pins', () => {
	it('pins and unpins a deck with its internal id', async () => {
		await authenticated.pin('GoaeQ');
		await authenticated.unpin('GoaeQ');

		expect(requests).toHaveLength(2);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/decks/pins/GoaeQ`);
		expect(requests.at(1)?.method).toBe('DELETE');
		expect(requestedUrl(1).href).toBe(`${BASE}/decks/pins/GoaeQ`);
	});

	it('reorders the pinned decks with the explicit id list', async () => {
		await authenticated.reorderPins([' GoaeQ ', 'deck-02']);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${BASE}/decks/pins/order`);
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual({ deckIds: ['GoaeQ', 'deck-02'] });
	});

	it('rejects blank ids and malformed orders before sending', async () => {
		const pinError = await captureError(() => authenticated.pin(' '));
		expect(pinError).toBeInstanceOf(TypeError);
		expect((pinError as TypeError).message).toBe('internalId must not be empty');

		const unpinError = await captureError(() => authenticated.unpin(''));
		expect(unpinError).toBeInstanceOf(TypeError);

		const orderError = await captureError(() => authenticated.reorderPins(['GoaeQ', ' ']));
		expect(orderError).toBeInstanceOf(TypeError);
		expect((orderError as TypeError).message).toBe('deckIds must be an array of non-empty strings');

		const notArray = await captureError(() => authenticated.reorderPins(undefined as unknown as string[]));
		expect(notArray).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.pin('GoaeQ')),
			captureError(() => api.unpin('GoaeQ')),
			captureError(() => api.reorderPins(['GoaeQ'])),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(http.post(`${BASE}/decks/pins/GoaeQ`, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => authenticated.pin('GoaeQ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('accepts the empty answers on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.pin('GoaeQ');
		await strict.unpin('GoaeQ');
		await strict.reorderPins(['GoaeQ']);
		expect(requests).toHaveLength(3);
	});
});

describe('DecksApi bookmarks mutation', () => {
	it('bookmarks and unbookmarks a deck with its internal id', async () => {
		await authenticated.bookmark('GoaeQ');
		await authenticated.unbookmark('GoaeQ');

		expect(requests).toHaveLength(2);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/deck-bookmarks/GoaeQ`);
		expect(requests.at(1)?.method).toBe('DELETE');
		expect(requestedUrl(1).href).toBe(`${BASE}/v1/deck-bookmarks/GoaeQ`);
	});

	it('rejects blank ids before sending', async () => {
		const bookmarkError = await captureError(() => authenticated.bookmark(' '));
		expect(bookmarkError).toBeInstanceOf(TypeError);

		const unbookmarkError = await captureError(() => authenticated.unbookmark(''));
		expect(unbookmarkError).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.bookmark('GoaeQ')),
			captureError(() => api.unbookmark('GoaeQ')),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answers on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.bookmark('GoaeQ');
		await strict.unbookmark('GoaeQ');
		expect(requests).toHaveLength(2);
	});
});
