import { likeCount } from '@test/fixtures';
import network from '@test/setup';
import { captureError, createApi, createStrictApi, requestedUrl, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';
import { LikeCountSchema } from '../../schema';

const BASE = 'https://api2.moxfield.com';
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';
const api = createApi().decks;
const authenticated = createApi({ auth: TEST_AUTH }).decks;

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
		const strict = createStrictApi({ auth: TEST_AUTH }).decks;

		const liked = await strict.like(PUBLIC_ID);
		const unliked = await strict.unlike(PUBLIC_ID);

		expect(LikeCountSchema.safeParse(likeCount).success).toBe(true);
		expect(liked.likeCount).toBe(1);
		expect(unliked.likeCount).toBe(1);
	});
});
