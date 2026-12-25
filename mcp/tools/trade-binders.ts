import type { default as MoxfieldApi } from '@lib/moxfield-api';
import CollectionSearchOptionsSchema from '@lib/schemas/input/collections/collection-search-options.schema';
import TradeBinderCreateOptionsSchema from '@lib/schemas/input/trade-binders/trade-binder-create-options.schema';
import TradeBinderDeleteOptionsSchema from '@lib/schemas/input/trade-binders/trade-binder-delete-options.schema';
import TradeBinderUpdateOptionsSchema from '@lib/schemas/input/trade-binders/trade-binder-update-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const tradeBinderIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Internal trade binder id from list_trade_binders, never its publicId.');
const tradeBinderSearchSchema = CollectionSearchOptionsSchema.extend({
	...projectionFields,
	publicId: z.string().trim().min(1).describe('Public id of the trade binder (the `publicId` field).'),
});
const tradeBinderUpdateSchema = TradeBinderUpdateOptionsSchema.extend({ id: tradeBinderIdField });
const tradeBinderDeleteSchema = TradeBinderDeleteOptionsSchema.extend({ id: tradeBinderIdField });
type TradeBinderSearchInput = z.infer<typeof tradeBinderSearchSchema>;
type TradeBinderUpdateInput = z.infer<typeof tradeBinderUpdateSchema>;
type TradeBinderDeleteInput = z.infer<typeof tradeBinderDeleteSchema>;

class TradeBindersTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List every trade binder of the signed-in account with its internal and public ids.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) => {
				AuthGuard.require(hasAuth, 'list_trade_binders');
				const binders = await api.tradeBinders.list();

				if (input.detail === 'full') {
					return binders;
				}
				if (input.fields !== undefined && input.fields.length > 0) {
					return binders.map(binder => Projections.pickFields(binder, input.fields ?? []));
				}

				return binders.map(binder => Projections.projectTradeBinder(binder));
			},
			inputSchema: z.object(projectionFields),
			name: 'list_trade_binders',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Search one trade binder by its public id with the collection filters and pagination.',
			handler: async (input: TradeBinderSearchInput) => {
				AuthGuard.require(hasAuth, 'get_trade_binder');

				return this.searchTradeBinder(api, input);
			},
			inputSchema: tradeBinderSearchSchema,
			name: 'get_trade_binder',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search one trade binder by its public id with the collection filters and pagination (alias of get_trade_binder).',
			handler: async (input: TradeBinderSearchInput) => {
				AuthGuard.require(hasAuth, 'search_trade_binder_cards');

				return this.searchTradeBinder(api, input);
			},
			inputSchema: tradeBinderSearchSchema,
			name: 'search_trade_binder_cards',
		});

		ToolRegistrar.register(server, {
			description: 'Create a trade binder with a name, optional description and visibility.',
			handler: async (input: z.infer<typeof TradeBinderCreateOptionsSchema>) => {
				AuthGuard.require(hasAuth, 'create_trade_binder');

				return Projections.projectTradeBinder(await api.tradeBinders.create(input));
			},
			inputSchema: TradeBinderCreateOptionsSchema,
			name: 'create_trade_binder',
		});

		ToolRegistrar.register(server, {
			description: 'Edit one trade binder by internal id; omitted fields keep their value.',
			handler: async (input: TradeBinderUpdateInput) => {
				AuthGuard.require(hasAuth, 'update_trade_binder');
				const { id, ...options } = input;

				return Projections.projectTradeBinder(await api.tradeBinders.update(id, options));
			},
			inputSchema: tradeBinderUpdateSchema,
			name: 'update_trade_binder',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description:
				'Delete one trade binder by internal id; pass deleteCards=true to also delete the cards stored in it.',
			handler: async (input: TradeBinderDeleteInput) => {
				AuthGuard.require(hasAuth, 'delete_trade_binder');
				const { id, ...options } = input;
				await api.tradeBinders.delete(id, options);

				return { success: true };
			},
			inputSchema: tradeBinderDeleteSchema,
			name: 'delete_trade_binder',
		});
	}

	private static async searchTradeBinder(api: MoxfieldApi, input: TradeBinderSearchInput): Promise<unknown> {
		const { detail, fields, publicId, ...options } = input;
		const page = await api.tradeBinders.get(publicId, options);

		return Projections.projectTradeBinderSearch(page, { detail, fields });
	}
}

export default TradeBindersTools;
