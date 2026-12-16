import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckComment, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';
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

describe('DecksApi.addComment', () => {
	it('adds a comment to the public deck and parses it', async () => {
		const comment = await authenticated.addComment(PUBLIC_ID, '  Great deck  ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/decks/all/${PUBLIC_ID}/comments`);
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual({ text: 'Great deck' });
		expect(comment.id).toBe('rKGXb');
	});

	it('rejects blank ids and texts before sending', async () => {
		const idError = await captureError(() => authenticated.addComment(' ', 'text'));
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('publicId must not be empty');

		const textError = await captureError(() => authenticated.addComment(PUBLIC_ID, ' '));
		expect(textError).toBeInstanceOf(TypeError);
		expect((textError as TypeError).message).toBe('text must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => api.addComment(PUBLIC_ID, 'text'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.addComment() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(
			http.post(
				`${BASE}/v1/decks/all/${PUBLIC_ID}/comments`,
				() => new HttpResponse('unauthorized', { status: 401 })
			)
		);

		const error = await captureError(() => authenticated.addComment(PUBLIC_ID, 'text'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const comment = await strict.addComment(PUBLIC_ID, 'text');

		expect(deckComment.id).toBe('rKGXb');
		expect(comment.id).toBe('rKGXb');
	});
});
