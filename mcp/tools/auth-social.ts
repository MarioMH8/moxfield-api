import type { CardTagPageType, CardTagType, default as MoxfieldApi } from '@lib/moxfield-api';
import CardTagDeleteOptionsSchema from '@lib/schemas/input/card-tags/card-tag-delete-options.schema';
import CardTagUpdateOptionsSchema from '@lib/schemas/input/card-tags/card-tag-update-options.schema';
import CardTagsOptionsSchema from '@lib/schemas/input/card-tags/card-tags-options.schema';
import CommentDeleteOptionsSchema from '@lib/schemas/input/comments/comment-delete-options.schema';
import PaginationOptionsSchema from '@lib/schemas/input/pagination/pagination-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const publicIdField = z.string().trim().min(1).describe('Public deck id.');
const commentIdField = z.string().trim().min(1).describe('Comment id.');
const tagIdField = z.string().trim().min(1).describe('Card tag id.');
const internalIdField = z.string().trim().min(1).describe('Internal deck id from list_my_decks.');
const commentTextField = z.string().trim().min(1).describe('Comment or reply text.');

const listCardTagsSchema = CardTagsOptionsSchema.extend(projectionFields);
const updateCardTagSchema = CardTagUpdateOptionsSchema.extend({ id: tagIdField });
const cardTagDeleteSchema = CardTagDeleteOptionsSchema.extend({
	...projectionFields,
	id: tagIdField,
});
const commentDeleteSchema = CommentDeleteOptionsSchema.extend({ commentId: commentIdField });
const recentCardTagsSchema = PaginationOptionsSchema;
const recentDeckTagsSchema = PaginationOptionsSchema.extend({ internalId: internalIdField });

class AuthSocialTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description: 'Like a public deck.',
			handler: async (input: { publicId: string }) => {
				AuthGuard.require(hasAuth, 'like_deck');

				return await api.decks.like(input.publicId);
			},
			inputSchema: z.object({ publicId: publicIdField }),
			name: 'like_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Remove the like from a public deck.',
			handler: async (input: { publicId: string }) => {
				AuthGuard.require(hasAuth, 'unlike_deck');

				return await api.decks.unlike(input.publicId);
			},
			inputSchema: z.object({ publicId: publicIdField }),
			name: 'unlike_deck',
		});

		ToolRegistrar.register(server, {
			description: 'Add a comment to a public deck; returns the new comment as a compact summary.',
			handler: async (input: { publicId: string; text: string }) => {
				AuthGuard.require(hasAuth, 'add_deck_comment');

				return Projections.projectComment(await api.decks.addComment(input.publicId, input.text));
			},
			inputSchema: z.object({ publicId: publicIdField, text: commentTextField }),
			name: 'add_deck_comment',
		});

		ToolRegistrar.register(server, {
			description: 'Edit the text of an existing comment.',
			handler: async (input: { commentId: string; text: string }) => {
				AuthGuard.require(hasAuth, 'edit_comment');
				await api.comments.edit(input.commentId, input.text);

				return { success: true };
			},
			inputSchema: z.object({ commentId: commentIdField, text: commentTextField }),
			name: 'edit_comment',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete one comment; pass remove=true to keep its place marked as removed when supported.',
			handler: async (input: { commentId: string; remove?: boolean | undefined }) => {
				AuthGuard.require(hasAuth, 'delete_comment');
				await api.comments.delete(input.commentId, { remove: input.remove });

				return { success: true };
			},
			inputSchema: commentDeleteSchema,
			name: 'delete_comment',
		});

		ToolRegistrar.register(server, {
			description: 'Reply to an existing comment; returns the new reply as a compact summary.',
			handler: async (input: { commentId: string; text: string }) => {
				AuthGuard.require(hasAuth, 'reply_to_comment');

				return Projections.projectComment(await api.comments.reply(input.commentId, input.text));
			},
			inputSchema: z.object({ commentId: commentIdField, text: commentTextField }),
			name: 'reply_to_comment',
		});

		ToolRegistrar.register(server, {
			description: 'Like one comment.',
			handler: async (input: { commentId: string }) => {
				AuthGuard.require(hasAuth, 'like_comment');

				return await api.comments.like(input.commentId);
			},
			inputSchema: z.object({ commentId: commentIdField }),
			name: 'like_comment',
		});

		ToolRegistrar.register(server, {
			description: 'Remove the like from one comment.',
			handler: async (input: { commentId: string }) => {
				AuthGuard.require(hasAuth, 'unlike_comment');

				return await api.comments.unlike(input.commentId);
			},
			inputSchema: z.object({ commentId: commentIdField }),
			name: 'unlike_comment',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the account card tags with compact card and deck summaries.',
			handler: async (input: {
				deckId?: string | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				filter?: string | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
				pricingProvider?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'list_card_tags');
				const { detail, fields, ...options } = input;

				return this.projectTagPage(await api.tags.list(options), { detail, fields });
			},
			inputSchema: listCardTagsSchema,
			name: 'list_card_tags',
		});

		ToolRegistrar.register(server, {
			description: 'Rename one card tag.',
			handler: async (input: { deckId?: string | undefined; id: string; name: string }) => {
				AuthGuard.require(hasAuth, 'update_card_tag');
				await api.tags.update(input.id, {
					deckId: input.deckId,
					name: input.name,
				});

				return { success: true };
			},
			inputSchema: updateCardTagSchema,
			name: 'update_card_tag',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete one card tag and return the replacement tag page.',
			handler: async (input: {
				deckId?: string | undefined;
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				filter?: string | undefined;
				filterDeckId?: string | undefined;
				id: string;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
				pricingProvider?: string | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'delete_card_tag');
				const { detail, fields, id, ...options } = input;

				return this.projectTagPage(await api.tags.delete(id, options), { detail, fields });
			},
			inputSchema: cardTagDeleteSchema,
			name: 'delete_card_tag',
		});

		ToolRegistrar.register(server, {
			description: 'Rename every global and deck tag called oldName into newName.',
			handler: async (input: { newName: string; oldName: string }) => {
				AuthGuard.require(hasAuth, 'rename_card_tags');

				return await api.tags.rename(input.oldName, input.newName);
			},
			inputSchema: z.object({
				newName: z.string().trim().min(1).describe('New tag name.'),
				oldName: z.string().trim().min(1).describe('Existing tag name.'),
			}),
			name: 'rename_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description:
				'Delete every card tag of the account, global and per-deck. This is a broad destructive operation.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'delete_all_card_tags');
				await api.tags.deleteAll();

				return { success: true };
			},
			inputSchema: z.object({}),
			name: 'delete_all_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete every global card tag of the account without touching deck-specific tags.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'delete_global_card_tags');
				await api.tags.deleteGlobal();

				return { success: true };
			},
			inputSchema: z.object({}),
			name: 'delete_global_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete every deck-specific card tag of one deck without touching global tags.',
			handler: async (input: { internalId: string }) => {
				AuthGuard.require(hasAuth, 'delete_deck_card_tags');
				await api.tags.deleteDeck(input.internalId);

				return { success: true };
			},
			inputSchema: z.object({ internalId: internalIdField }),
			name: 'delete_deck_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the most recent global card tag suggestions.',
			handler: async (input: { pageNumber?: number | undefined; pageSize?: number | undefined }) => {
				AuthGuard.require(hasAuth, 'recent_card_tags');

				return await api.tags.recentCardTags(input);
			},
			inputSchema: recentCardTagsSchema,
			name: 'recent_card_tags',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the most recent tag suggestions of one deck.',
			handler: async (input: {
				internalId: string;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				AuthGuard.require(hasAuth, 'recent_deck_tags');
				const { internalId, ...options } = input;

				return await api.tags.recentDeckTags(internalId, options);
			},
			inputSchema: recentDeckTagsSchema,
			name: 'recent_deck_tags',
		});
	}

	private static projectTagPage(
		page: CardTagPageType,
		options: undefined | { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }
	): unknown {
		if (options?.detail === 'full') {
			return page;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return {
				...page,
				data: page.data.map(tag => Projections.pickFields(tag, options.fields ?? [])),
			};
		}

		return { ...page, data: page.data.map(tag => this.tagSummary(tag)) };
	}

	private static tagSummary(tag: CardTagType): unknown {
		return {
			card: Projections.projectCardSummary(tag.card),
			deck: tag.deck ?? undefined,
			deckId: tag.deckId,
			id: tag.id,
			name: tag.name,
		};
	}
}

export default AuthSocialTools;
