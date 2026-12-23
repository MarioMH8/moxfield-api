import type { default as MoxfieldApi } from '@lib/moxfield-api';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import ToolRegistrar from './register';

const idSchema = z.object({ id: z.string().trim().min(1) });

class PostTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Create a Moxfield post.',
			handler: async (input: {
				context?: string | undefined;
				contextId?: string | undefined;
				parentPostId?: string | undefined;
				text: string;
			}) => {
				AuthGuard.require(hasAuth, 'create_post');
				const { text, ...rest } = input;

				return await api.posts.create({ ...rest, text });
			},
			inputSchema: z.object({
				context: z.string().optional(),
				contextId: z.string().optional(),
				parentPostId: z.string().optional(),
				text: z.string().trim().min(1),
			}),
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
			description: 'Read the replies of one Moxfield post.',
			handler: async (input: { id: string; limit?: number | undefined }) =>
				await api.posts.replies(input.id, { limit: input.limit }),
			inputSchema: z.object({ id: z.string().trim().min(1), limit: z.number().int().min(1).max(100).optional() }),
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
		reaction('delete_post', 'Delete a Moxfield post.', id => api.posts.delete(id));
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read link preview metadata.',
			handler: async (input: { url: string }) => await api.posts.metadata(input.url),
			inputSchema: z.object({ url: z.url() }),
			name: 'get_link_metadata',
		});
	}
}

export default PostTools;
