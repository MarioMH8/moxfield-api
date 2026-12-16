import { describe, expect, it } from 'bun:test';

import { requests } from '../../../test/fixtures';
import StrictMoxfieldApi from '../../moxfield-api.strict';

const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';

function calls(): string[] {
	return requests.map(request => `${request.method} ${new URL(request.url).pathname}`);
}

describe('social deck surface on the strict entrypoint', () => {
	it('drives deck likes, comments, replies and reactions through the strict entrypoint', async () => {
		const api = new StrictMoxfieldApi({ auth: { accessToken: 'token', userId: 'APbWA' } });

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
		expect(calls()).toEqual([
			`POST /v1/decks/all/${PUBLIC_ID}/like`,
			`POST /v1/decks/all/${PUBLIC_ID}/unlike`,
			`POST /v1/decks/all/${PUBLIC_ID}/comments`,
			`POST /v1/comments/${comment.id}/replies`,
			`PUT /v1/comments/${reply.id}`,
			`POST /v1/comments/${comment.id}/like`,
			`POST /v1/comments/${comment.id}/unlike`,
			`DELETE /v1/comments/${comment.id}`,
		]);
	});
});
