import type { default as MoxfieldApi } from '@lib/moxfield-api';
import CollectionAddOptionsSchema from '@lib/schemas/input/collections/collection-add-options.schema';
import CollectionBulkMoveOptionsSchema from '@lib/schemas/input/collections/collection-bulk-move-options.schema';
import CollectionBulkOptionsSchema from '@lib/schemas/input/collections/collection-bulk-options.schema';
import CollectionUpdateOptionsSchema from '@lib/schemas/input/collections/collection-update-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';

const collectionItemIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Collection card id: the `id` field from collection.search(), never a card or printing id.');
const updateCollectionCardSchema = CollectionUpdateOptionsSchema.extend({ id: collectionItemIdField });
type UpdateCollectionCardInput = z.infer<typeof updateCollectionCardSchema>;

class CollectionWriteTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description:
				'Add copies of one card to the signed-in Moxfield collection; returns the new collection item.',
			handler: async (input: z.infer<typeof CollectionAddOptionsSchema>) => {
				AuthGuard.require(hasAuth, 'add_collection_card');

				return Projections.projectCollectionItem(await api.collection.add(input));
			},
			inputSchema: CollectionAddOptionsSchema,
			name: 'add_collection_card',
		});

		ToolRegistrar.register(server, {
			description: 'Edit one collection item by collection card id; omitted fields keep their value.',
			handler: async (input: UpdateCollectionCardInput) => {
				AuthGuard.require(hasAuth, 'update_collection_card');
				const { id, ...options } = input;

				return Projections.projectCollectionItem(await api.collection.update(id, options));
			},
			inputSchema: updateCollectionCardSchema,
			name: 'update_collection_card',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove one collection item by collection card id.',
			handler: async (input: { id: string }) => {
				AuthGuard.require(hasAuth, 'remove_collection_card');
				await api.collection.remove(input.id);

				return { success: true };
			},
			inputSchema: z.object({ id: collectionItemIdField }),
			name: 'remove_collection_card',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Delete every card of the signed-in collection. This is a broad destructive operation.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'clear_collection');
				await api.collection.clear();

				return { success: true };
			},
			inputSchema: z.object({}),
			name: 'clear_collection',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Remove many collection items by their collection card ids.',
			handler: async (input: z.infer<typeof CollectionBulkOptionsSchema>) => {
				AuthGuard.require(hasAuth, 'bulk_remove_collection');
				await api.collection.bulkRemove(input);

				return { success: true };
			},
			inputSchema: CollectionBulkOptionsSchema,
			name: 'bulk_remove_collection',
		});

		ToolRegistrar.register(server, {
			description: 'Move many collection items into one trade binder by internal binder id.',
			handler: async (input: z.infer<typeof CollectionBulkMoveOptionsSchema>) => {
				AuthGuard.require(hasAuth, 'bulk_move_collection_to_trade_binder');
				await api.collection.bulkMoveToTradeBinder(input);

				return { success: true };
			},
			inputSchema: CollectionBulkMoveOptionsSchema,
			name: 'bulk_move_collection_to_trade_binder',
		});

		ToolRegistrar.register(server, {
			description: 'Move many collection items out of their trade binder while keeping them in the collection.',
			handler: async (input: z.infer<typeof CollectionBulkOptionsSchema>) => {
				AuthGuard.require(hasAuth, 'bulk_remove_collection_from_trade_binder');
				await api.collection.bulkRemoveFromTradeBinder(input);

				return { success: true };
			},
			inputSchema: CollectionBulkOptionsSchema,
			name: 'bulk_remove_collection_from_trade_binder',
		});
	}
}

export default CollectionWriteTools;
