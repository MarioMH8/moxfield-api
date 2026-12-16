import network from '@test/setup';
import { captureError, createApi, createStrictApi, requestedUrl, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const BASE = 'https://api2.moxfield.com';
const DELETE_URL = `${BASE}/v1/decks/GoaeQ`;

const api = createApi().decks;
const authenticated = createApi({ auth: TEST_AUTH }).decks;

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
		const strict = createStrictApi({ auth: TEST_AUTH }).decks;

		expect(await strict.delete('GoaeQ')).toBeUndefined();
	});
});
