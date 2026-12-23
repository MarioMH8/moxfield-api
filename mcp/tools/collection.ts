import type { default as MoxfieldApi } from '@lib/moxfield-api';
import CollectionSearchOptionsSchema from '@lib/schemas/input/collections/collection-search-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const searchCollectionSchema = CollectionSearchOptionsSchema.extend(projectionFields);
const searchPublicCollectionSchema = searchCollectionSchema.extend({
	publicId: z
		.string()
		.trim()
		.min(1)
		.describe('Public id of the collection (`collectionPublicId` of the account), not its user name.'),
});
type SearchCollectionInput = z.infer<typeof searchCollectionSchema>;
type SearchPublicCollectionInput = z.infer<typeof searchPublicCollectionSchema>;

class CollectionTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search the signed-in account collection with Scryfall syntax, filters and pagination; returns compact collection items.',
			handler: async (input: SearchCollectionInput) => {
				AuthGuard.require(hasAuth, 'search_collection');
				const { detail, fields, ...options } = input;
				const page = await api.collection.search(options);

				return Projections.projectCollectionPage(page, { detail, fields });
			},
			inputSchema: searchCollectionSchema,
			name: 'search_collection',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search a public collection by its public id with the collection filters and pagination; needs no session.',
			handler: async (input: SearchPublicCollectionInput) => {
				const { detail, fields, publicId, ...options } = input;
				const page = await api.collection.searchPublic(publicId, options);

				return Projections.projectPublicCollectionPage(page, { detail, fields });
			},
			inputSchema: searchPublicCollectionSchema,
			name: 'search_public_collection',
		});
	}
}

export default CollectionTools;
