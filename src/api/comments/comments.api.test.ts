import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckComment, likeCount, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { DeckCommentSchema, LikeCountSchema } from '../../schema';
import CommentsApi from './comments.api';

const BASE = 'https://api2.moxfield.com';
const COMMENT_ID = 'rKGXb';
const api = new CommentsApi(new JsonReader());
const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};
const authenticated = new CommentsApi(new JsonReader(fetch, authenticator), authenticator);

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

describe('CommentsApi.edit', () => {
	it('edits the comment text', async () => {
		await authenticated.edit(COMMENT_ID, '  Updated text  ');

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}`);
		expect(requests.at(0)?.headers.get('content-type')).toBe('application/json');
		expect(await requests.at(0)?.json()).toEqual({ text: 'Updated text' });
	});

	it('rejects blank ids and texts before sending', async () => {
		const idError = await captureError(() => authenticated.edit(' ', 'text'));
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('commentId must not be empty');

		const textError = await captureError(() => authenticated.edit(COMMENT_ID, ' '));
		expect(textError).toBeInstanceOf(TypeError);
		expect((textError as TypeError).message).toBe('text must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new CommentsApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.edit(COMMENT_ID, 'text')).toBeUndefined();
	});
});

describe('CommentsApi.delete', () => {
	it('deletes the comment with the optional remove query', async () => {
		await authenticated.delete(COMMENT_ID, { remove: true });

		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}?remove=true`);
	});

	it('omits the remove query when not set', async () => {
		await authenticated.delete(COMMENT_ID);

		expect(requestedUrl(0).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}`);
	});

	it('rejects a blank id before sending', async () => {
		const error = await captureError(() => authenticated.delete(' '));
		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new CommentsApi(new StrictReader(fetch, authenticator), authenticator);

		expect(await strict.delete(COMMENT_ID)).toBeUndefined();
	});
});

describe('CommentsApi.reply and reactions', () => {
	it('replies with the trimmed text and parses the new comment', async () => {
		const reply = await authenticated.reply(COMMENT_ID, '  Thanks  ');

		expect(requests.at(0)?.method).toBe('POST');
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}/replies`);
		expect(await requests.at(0)?.json()).toEqual({ text: 'Thanks' });
		expect(reply.id).toBe('rKGXb');
	});

	it('likes and unlikes the comment', async () => {
		const liked = await authenticated.like(COMMENT_ID);
		const unliked = await authenticated.unlike(COMMENT_ID);

		expect(requests).toHaveLength(2);
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}/like`);
		expect(requestedUrl(1).href).toBe(`${BASE}/v1/comments/${COMMENT_ID}/unlike`);
		expect(liked).toEqual(likeCount);
		expect(unliked.likeCount).toBe(1);
	});

	it('rejects blank ids and texts before sending', async () => {
		const replyError = await captureError(() => authenticated.reply(COMMENT_ID, ''));
		expect(replyError).toBeInstanceOf(TypeError);

		const likeError = await captureError(() => authenticated.like(' '));
		expect(likeError).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const errors = await Promise.all([
			captureError(() => api.edit(COMMENT_ID, 'text')),
			captureError(() => api.delete(COMMENT_ID)),
			captureError(() => api.reply(COMMENT_ID, 'text')),
			captureError(() => api.like(COMMENT_ID)),
			captureError(() => api.unlike(COMMENT_ID)),
		]);

		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(
			http.post(`${BASE}/v1/comments/${COMMENT_ID}/like`, () => new HttpResponse('unauthorized', { status: 401 }))
		);

		const error = await captureError(() => authenticated.like(COMMENT_ID));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixtures on the strict entrypoint', async () => {
		const strict = new CommentsApi(new StrictReader(fetch, authenticator), authenticator);

		const reply = await strict.reply(COMMENT_ID, 'text');
		const liked = await strict.like(COMMENT_ID);
		const unliked = await strict.unlike(COMMENT_ID);

		expect(DeckCommentSchema.safeParse(deckComment).success).toBe(true);
		expect(LikeCountSchema.safeParse(likeCount).success).toBe(true);
		expect(reply.id).toBe('rKGXb');
		expect(liked.likeCount).toBe(1);
		expect(unliked.likeCount).toBe(1);
	});
});
