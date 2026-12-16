import { deckComment } from '@test/fixtures';
import network from '@test/setup';
import { captureError, createApi, createStrictApi, requestedUrl, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const BASE = 'https://api2.moxfield.com';
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';
const api = createApi().decks;
const authenticated = createApi({ auth: TEST_AUTH }).decks;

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
		const strict = createStrictApi({ auth: TEST_AUTH }).decks;

		const comment = await strict.addComment(PUBLIC_ID, 'text');

		expect(deckComment.id).toBe('rKGXb');
		expect(comment.id).toBe('rKGXb');
	});
});
