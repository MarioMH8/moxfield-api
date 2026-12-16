import { describe, expect, it } from 'bun:test';

import { deckComment, likeCount } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';

interface Answer {
	body: unknown;
	method: string;
	path: string;
}

const ANSWERS: readonly Answer[] = [
	{ body: likeCount, method: 'POST', path: `/v1/decks/all/${PUBLIC_ID}/like` },
	{ body: likeCount, method: 'POST', path: `/v1/decks/all/${PUBLIC_ID}/unlike` },
	{ body: deckComment, method: 'POST', path: `/v1/decks/all/${PUBLIC_ID}/comments` },
	{ body: deckComment, method: 'POST', path: '/v1/comments/rKGXb/replies' },
	{ body: undefined, method: 'PUT', path: '/v1/comments/rKGXb' },
	{ body: likeCount, method: 'POST', path: '/v1/comments/rKGXb/like' },
	{ body: likeCount, method: 'POST', path: '/v1/comments/rKGXb/unlike' },
	{ body: undefined, method: 'DELETE', path: '/v1/comments/rKGXb' },
];

function socialFetcher(calls: { method: string; path: string }[]): typeof fetch {
	return ((input: Request | string | URL, init?: RequestInit) => {
		const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
		const method = init?.method ?? 'GET';
		calls.push({ method, path: url.pathname });

		const answer = ANSWERS.find(candidate => candidate.method === method && candidate.path === url.pathname);
		if (answer === undefined) {
			return Promise.resolve(new Response('not found', { status: 404 }));
		}
		if (answer.body === undefined) {
			return Promise.resolve(new Response(undefined, { status: 204 }));
		}

		return Promise.resolve(Response.json(answer.body as Record<string, unknown>));
	}) as typeof fetch;
}

describe('social deck surface on the strict entrypoint', () => {
	it('drives deck likes, comments, replies and reactions through the strict entrypoint', async () => {
		const calls: { method: string; path: string }[] = [];
		const api = new StrictMoxfieldApi({
			auth: { accessToken: 'token', userId: 'APbWA' },
			fetcher: socialFetcher(calls),
		});

		const liked = await api.decks.like(PUBLIC_ID);
		const unliked = await api.decks.unlike(PUBLIC_ID);
		const comment = await api.decks.addComment(PUBLIC_ID, 'Great deck');
		const reply = await api.comments.reply(comment.id, 'Thanks!');
		await api.comments.edit(reply.id, 'Thanks again!');
		const commentLiked = await api.comments.like(comment.id);
		const commentUnliked = await api.comments.unlike(comment.id);
		await api.comments.delete(comment.id);

		expect(liked.likeCount).toBe(1);
		expect(unliked.likeCount).toBe(1);
		expect(comment.id).toBe('rKGXb');
		expect(reply.id).toBe('rKGXb');
		expect(commentLiked.likeCount).toBe(1);
		expect(commentUnliked.likeCount).toBe(1);
		const called = calls.map(call => `${call.method} ${call.path}`);
		called.sort((left, right) => left.localeCompare(right));
		const expected = ANSWERS.map(answer => `${answer.method} ${answer.path}`);
		expected.sort((left, right) => left.localeCompare(right));
		expect(called).toEqual(expected);
	});
});
