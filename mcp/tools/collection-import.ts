import type { default as MoxfieldApi } from '@lib/moxfield-api';
import CollectionImportOptionsSchema from '@lib/schemas/input/collections/collection-import-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Base64File from './base64-file';
import ToolRegistrar from './register';

const importDeckSchema = CollectionImportOptionsSchema.extend({
	deckId: z.string().trim().min(1).describe('Internal deck id from list_my_decks, never its publicId.'),
});
const importProfileSchema = CollectionImportOptionsSchema.extend({
	username: z.string().trim().min(1).describe('Moxfield user name whose public collection is imported.'),
});
const importFileSchema = CollectionImportOptionsSchema.extend({
	contentBase64: z.string().min(1).describe('Base64 content of the collection file.'),
	filename: z.string().trim().min(1).describe('Filename for the uploaded file, for example collection.txt.'),
});

type ImportDeckInput = z.infer<typeof importDeckSchema>;
type ImportProfileInput = z.infer<typeof importProfileSchema>;
type ImportFileInput = z.infer<typeof importFileSchema>;

class CollectionImportTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			description: 'Import one deck into the signed-in collection; returns the imported count and errors.',
			handler: async (input: ImportDeckInput) => {
				AuthGuard.require(hasAuth, 'import_deck_to_collection');
				const { deckId, ...options } = input;

				return await api.collection.importDeck(deckId, options);
			},
			inputSchema: importDeckSchema,
			name: 'import_deck_to_collection',
		});

		ToolRegistrar.register(server, {
			description: 'Import another user public collection into the signed-in collection.',
			handler: async (input: ImportProfileInput) => {
				AuthGuard.require(hasAuth, 'import_profile_to_collection');
				const { username, ...options } = input;

				return await api.collection.importProfile(username, options);
			},
			inputSchema: importProfileSchema,
			name: 'import_profile_to_collection',
		});

		ToolRegistrar.register(server, {
			description: 'Import a base64-encoded collection file into the signed-in collection (multipart upload).',
			handler: async (input: ImportFileInput) => {
				AuthGuard.require(hasAuth, 'import_file_to_collection');
				const file = Base64File.decode(input.contentBase64, input.filename);
				const { cardLanguageId, condition, pricingProvider, tradeBinderId } = input;

				return await api.collection.importFile(file, {
					cardLanguageId,
					condition,
					pricingProvider,
					tradeBinderId,
				});
			},
			inputSchema: importFileSchema,
			name: 'import_file_to_collection',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Download the signed-in collection as text; rejects non-text/HTML responses.',
			handler: async () => {
				AuthGuard.require(hasAuth, 'download_collection');

				return await api.collection.download();
			},
			inputSchema: z.object({}),
			name: 'download_collection',
		});
	}
}

export default CollectionImportTools;
