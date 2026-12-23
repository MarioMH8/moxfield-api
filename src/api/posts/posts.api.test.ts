import { post } from '@test/fixtures';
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
