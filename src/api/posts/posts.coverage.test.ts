import { feedPage, likeCount, linkMetadata, post, repostCount } from '@test/fixtures';
import network from '@test/setup';
import { captureError, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { UnauthenticatedMoxfieldError } from '../../error';

const SOCIAL = 'https://social-api.moxfield.com';

describe('posts coverage on strict', () => {
	it('runs the whole post surface on strict', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).posts;

		const created = await api.create({ mentions: ['mario'], text: 'Hello' });
		const single = await api.get(post.id);
		const replies = await api.replies(post.id);
		const liked = await api.like(post.id);
		const unliked = await api.unlike(post.id);
		const reposted = await api.repost(post.id);
		const unreposted = await api.unrepost(post.id);
		const metadata = await api.metadata('https://example.com');
		await api.delete(post.id);

		expect(created.id).toBe(post.id);
		expect(single.id).toBe(post.id);
		expect(replies.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
		expect(liked).toEqual(likeCount);
		expect(unliked).toEqual(likeCount);
		expect(reposted).toEqual(repostCount);
		expect(unreposted).toEqual(repostCount);
		expect(metadata).toEqual(linkMetadata);
		expect(requests.length).toBe(9);
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/posts`);
	});

	it('rejects invalid inputs before sending', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).posts;

		expect(await captureError(() => api.create({ text: ' ' }))).toBeInstanceOf(Error);
		expect(await captureError(() => api.get(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.replies(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.like(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.repost(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.delete(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => api.metadata(' '))).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('maps API errors and requires a session for mutations', async () => {
		network.use(http.get(`${SOCIAL}/posts/${post.id}`, () => new HttpResponse('', { status: 404 })));
		expect(await captureError(() => createStrictApi().posts.get(post.id))).toBeInstanceOf(Error);

		const anonymous = createStrictApi().posts;
		expect(await captureError(() => anonymous.create({ text: 'x' }))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.like(post.id))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unlike(post.id))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.repost(post.id))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unrepost(post.id))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.delete(post.id))).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
