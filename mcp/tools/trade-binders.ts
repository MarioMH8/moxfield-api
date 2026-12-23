import type { default as MoxfieldApi } from '@lib/moxfield-api';
import CollectionSearchOptionsSchema from '@lib/schemas/input/collections/collection-search-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const tradeBinderSearchSchema = CollectionSearchOptionsSchema.extend({
	...projectionFields,
	publicId: z.string().trim().min(1).describe('Public id of the trade binder (the `publicId` field).'),
});
type TradeBinderSearchInput = z.infer<typeof tradeBinderSearchSchema>;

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
				const { detail, fields, publicId, ...options } = input;
				const page = await api.tradeBinders.get(publicId, options);

				return Projections.projectTradeBinderSearch(page, { detail, fields });
			},
			inputSchema: tradeBinderSearchSchema,
			name: 'get_trade_binder',
		});
	}
}

export default TradeBindersTools;
