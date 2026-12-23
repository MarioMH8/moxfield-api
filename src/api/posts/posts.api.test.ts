import { feedPage, likeCount, linkMetadata, post, repostCount } from '@test/fixtures';
import { captureError, createApi, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';

const SOCIAL = 'https://social-api.moxfield.com';

describe('PostsApi.create', () => {
	it('creates a post as multipart with all optional fields', async () => {
		const api = createApi({ auth: TEST_AUTH }).posts;

		const created = await api.create({
			attachmentKeys: ['key-1'],
			context: 'deck',
			contextId: 'deck-1',
			mentions: ['mario'],
			parentPostId: 'post-0',
			text: 'Hello Moxfield',
		});

		expect(created.id).toBe(post.id);
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/posts`);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('content-type')?.startsWith('multipart/form-data; boundary=')).toBe(true);
		const form = await requests.at(0)?.formData();
		expect(form?.get('text')).toBe('Hello Moxfield');
		expect(form?.getAll('mentions')).toEqual(['mario']);
		expect(form?.getAll('attachmentKeys')).toEqual(['key-1']);
		expect(form?.get('parentPostId')).toBe('post-0');
		expect(form?.get('context')).toBe('deck');
		expect(form?.get('contextId')).toBe('deck-1');
	});

	it('validates the answer on strict and rejects invalid input before sending', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).posts;
		const created = await strict.create({ text: 'Hello Moxfield' });
		expect(created.id).toBe(post.id);

		expect(await captureError(() => strict.create({ text: ' ' }))).toBeInstanceOf(Error);
		expect(await captureError(() => strict.create({ extra: true, text: 'x' } as never))).toBeInstanceOf(Error);
	});

	it('requires a session', async () => {
		expect(await captureError(() => createApi().posts.create({ text: 'x' }))).toBeInstanceOf(
			UnauthenticatedMoxfieldError
		);
	});
});

describe('PostsApi reads', () => {
	it('reads one post and its replies without a session', async () => {
		const api = createApi().posts;

		const single = await api.get('post-1');
		const replies = await api.replies('post-1', { action: 'after', limit: 2, timestamp: 'now' });

		expect(single.id).toBe(post.id);
		expect(replies.feed.map(item => item.id)).toEqual(feedPage.feed.map(item => item.id));
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/posts/post-1`);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/posts/post-1/replies?limit=2&action=after&timestamp=now`);
	});

	it('validates on strict and rejects blank ids', async () => {
		const strict = createStrictApi().posts;
		const single = await strict.get('post-1');
		const replies = await strict.replies('post-1');
		expect(single.id).toBe(post.id);
		expect(replies.feed.length).toBe(1);
		expect(await captureError(() => strict.get(' '))).toBeInstanceOf(TypeError);
		expect(await captureError(() => strict.replies(' '))).toBeInstanceOf(TypeError);
	});
});

describe('PostsApi reactions and metadata', () => {
	it('likes, unlikes, reposts, unreposts, deletes and reads link metadata', async () => {
		const api = createApi({ auth: TEST_AUTH }).posts;

		expect(await api.like('post-1')).toEqual(likeCount);
		expect(await api.unlike('post-1')).toEqual(likeCount);
		expect(await api.repost('post-1')).toEqual(repostCount);
		expect(await api.unrepost('post-1')).toEqual(repostCount);
		expect(await api.delete('post-1')).toBeUndefined();
		expect(await api.metadata('https://example.com')).toEqual(linkMetadata);

		expect(requests.map(request => `${request.method} ${request.url.replace(SOCIAL, '')}`)).toEqual([
			'POST /posts/post-1/like',
			'POST /posts/post-1/unlike',
			'POST /posts/post-1/repost',
			'POST /posts/post-1/unrepost',
			'DELETE /posts/post-1',
			'POST /posts/meta-data',
		]);
		expect(await requests.at(5)?.json()).toEqual({ url: 'https://example.com' });
	});

	it('validates on strict and requires a session for mutations', async () => {
		const strict = createStrictApi({ auth: TEST_AUTH }).posts;
		const reposted = await strict.repost('post-1');
		expect(reposted.repostCount).toBe(repostCount.repostCount);
		expect(await strict.metadata('https://example.com')).toEqual(linkMetadata);

		const anonymous = createApi().posts;
		expect(await captureError(() => anonymous.like('post-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unlike('post-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.repost('post-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.unrepost('post-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(await captureError(() => anonymous.delete('post-1'))).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});
});
