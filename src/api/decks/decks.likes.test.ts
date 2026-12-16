import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { likeCount, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { LikeCountSchema } from '../../schema';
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

describe('DecksApi like and unlike', () => {
	it('likes a public deck and parses the like count', async () => {
		const result = await authenticated.like(PUBLIC_ID);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/decks/all/${PUBLIC_ID}/like`);
		expect(result).toEqual(likeCount);
	});

	it('removes the like of a public deck', async () => {
		const result = await authenticated.unlike(PUBLIC_ID);

		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/decks/all/${PUBLIC_ID}/unlike`);
		expect(result.likeCount).toBe(1);
	});

	it('rejects a blank public id before sending', async () => {
		const likeError = await captureError(() => authenticated.like(' '));
		expect(likeError).toBeInstanceOf(TypeError);
		expect((likeError as TypeError).message).toBe('publicId must not be empty');

		const unlikeError = await captureError(() => authenticated.unlike(''));
		expect(unlikeError).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.like(PUBLIC_ID)),
			captureError(() => api.unlike(PUBLIC_ID)),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(
			http.post(`${BASE}/v1/decks/all/${PUBLIC_ID}/like`, () => new HttpResponse('unauthorized', { status: 401 }))
		);

		const error = await captureError(() => authenticated.like(PUBLIC_ID));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const liked = await strict.like(PUBLIC_ID);
		const unliked = await strict.unlike(PUBLIC_ID);

		expect(LikeCountSchema.safeParse(likeCount).success).toBe(true);
		expect(liked.likeCount).toBe(1);
		expect(unliked.likeCount).toBe(1);
	});
});
