import type { default as MoxfieldApi } from '@lib/moxfield-api';
import NotificationFeedOptionsSchema from '@lib/schemas/input/notifications/notification-feed-options.schema';
import PostCreateOptionsSchema from '@lib/schemas/input/posts/post-create-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import ToolRegistrar from './register';

const idSchema = z.object({ id: z.string().trim().min(1).describe('Post id.') });
const repliesSchema = NotificationFeedOptionsSchema.extend({
	id: z.string().trim().min(1).describe('Post id.'),
});

class PostTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description:
				'Create a post as multipart form data with text and optional mentions, attachments, parent post and context.',
			handler: async (input: Parameters<typeof api.posts.create>[0]) => {
				AuthGuard.require(hasAuth, 'create_post');

				return await api.posts.create(input);
			},
			inputSchema: PostCreateOptionsSchema,
			name: 'create_post',
		});
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read one Moxfield post.',
			handler: async (input: { id: string }) => await api.posts.get(input.id),
			inputSchema: idSchema,
			name: 'get_post',
		});
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the replies of one Moxfield post.',
			handler: async (input: {
				action?: string | undefined;
				id: string;
				limit?: number | undefined;
				timestamp?: string | undefined;
			}) => {
				const { id, ...options } = input;

				return await api.posts.replies(id, options);
			},
			inputSchema: repliesSchema,
			name: 'list_post_replies',
		});
		const reaction = (name: string, description: string, run: (id: string) => Promise<unknown>): void => {
			ToolRegistrar.register(server, {
				annotations: { destructiveHint: true },
				description,
				handler: async (input: { id: string }) => {
					AuthGuard.require(hasAuth, name);
					await run(input.id);
				},
				inputSchema: idSchema,
				name,
			});
		};
		reaction('like_post', 'Like a Moxfield post.', id => api.posts.like(id));
		reaction('unlike_post', 'Unlike a Moxfield post.', id => api.posts.unlike(id));
		reaction('repost_post', 'Repost a Moxfield post.', id => api.posts.repost(id));
		reaction('unrepost_post', 'Remove a repost.', id => api.posts.unrepost(id));
		reaction('delete_post', 'Delete a Moxfield post; this is destructive.', id => api.posts.delete(id));
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read link preview metadata for a URL.',
			handler: async (input: { url: string }) => await api.posts.metadata(input.url),
			inputSchema: z.object({ url: z.url() }),
			name: 'get_post_metadata',
		});
	}
}

export default PostTools;
