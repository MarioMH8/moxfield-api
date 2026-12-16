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
const DELETE_URL = `${BASE}/v1/decks/GoaeQ`;
const RESTORE_URL = `${BASE}/decks/deleted/GoaeQ`;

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

describe('DecksApi.delete', () => {
	it('deletes the deck with the internal id and no body', async () => {
		await authenticated.delete('GoaeQ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(DELETE_URL);
		expect(requests.at(0)?.body).toBeNull();
	});

	it('rejects a blank id before sending the request', async () => {
		const error = await captureError(() => authenticated.delete(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('rejects an undefined id before sending the request', async () => {
		const error = await captureError(() => authenticated.delete(undefined as unknown as string));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.delete('GoaeQ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.delete() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(http.delete(DELETE_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => authenticated.delete('GoaeQ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.delete('GoaeQ')).toBeUndefined();
	});
});

describe('DecksApi.restore', () => {
	it('restores the deleted deck with no body', async () => {
		await authenticated.restore('GoaeQ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(RESTORE_URL);
		expect(requests.at(0)?.body).toBeNull();
	});

	it('rejects a blank id before sending the request', async () => {
		const error = await captureError(() => authenticated.restore(''));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('internalId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.restore('GoaeQ'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.restore() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.restore('GoaeQ')).toBeUndefined();
	});
});
