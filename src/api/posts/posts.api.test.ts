import { feedPage, likeCount, linkMetadata, post } from '@test/fixtures';
import { captureError, createApi, createStrictApi, requests, TEST_AUTH } from '@test/support';
import { describe, expect, it } from 'bun:test';

const SOCIAL = 'https://social-api.moxfield.com';

describe('PostsApi', () => {
	it('creates a post as multipart and reads its replies', async () => {
		const api = createApi({ auth: TEST_AUTH }).posts;

		const created = await api.create({
			attachmentKeys: ['key-1'],
			context: 'deck',
			contextId: 'deck-1',
			mentions: ['mario'],
			text: 'Hello Moxfield',
		});
		const replies = await api.replies('post-1', { limit: 2 });

		expect(created.id).toBe(post.id);
		expect(replies.data.length).toBe(feedPage.data.length);
		expect(requests.at(0)?.url).toBe(`${SOCIAL}/posts`);
		expect(requests.at(0)?.headers.get('content-type')?.startsWith('multipart/form-data; boundary=')).toBe(true);
		const form = await requests.at(0)?.formData();
		expect(form?.get('text')).toBe('Hello Moxfield');
		expect(form?.getAll('mentions')).toEqual(['mario']);
		expect(form?.getAll('attachmentKeys')).toEqual(['key-1']);
		expect(requests.at(1)?.url).toBe(`${SOCIAL}/posts/post-1/replies?limit=2`);
	});

	it('reacts, deletes, reads metadata and strict parses', async () => {
		const api = createStrictApi({ auth: TEST_AUTH }).posts;

		const liked = await api.like('post-1');
		const unliked = await api.unlike('post-1');
		const reposted = await api.repost('post-1');
		const unreposted = await api.unrepost('post-1');
		expect(liked.likeCount).toBe(likeCount.likeCount);
		expect(unliked.likeCount).toBe(likeCount.likeCount);
		expect(reposted.likeCount).toBe(likeCount.likeCount);
		expect(unreposted.likeCount).toBe(likeCount.likeCount);
		await api.delete('post-1');
		expect(await api.metadata('https://example.com')).toEqual(linkMetadata);
		const single = await api.get('post-1');
		expect(single.id).toBe('post-1');
	});

	it('requires a session for mutations', async () => {
		const anonymous = createApi().posts;

		expect(await captureError(() => anonymous.create({ text: 'x' }))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.like('post-1'))).toBeInstanceOf(Error);
		expect(await captureError(() => anonymous.delete('post-1'))).toBeInstanceOf(Error);
	});
});
