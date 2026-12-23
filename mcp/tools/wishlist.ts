import type { default as MoxfieldApi } from '@lib/moxfield-api';
import PreferredPrintingsOptionsSchema from '@lib/schemas/input/wishlist/preferred-printings-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const preferredPrintingsPageSchema = PreferredPrintingsOptionsSchema.extend(projectionFields);
const preferredPrintingSchema = z.object({
	...projectionFields,
	uniqueCardId: z.string().trim().min(1).describe('Unique card id (`uniqueCardId`), not a printing id.'),
});
type PreferredPrintingsPageInput = z.infer<typeof preferredPrintingsPageSchema>;
type PreferredPrintingInput = z.infer<typeof preferredPrintingSchema>;

class WishlistTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the signed-in account wish list: the wish-list deck plus the viewer state for it.',
			handler: async (input: { detail?: 'full' | 'summary' | undefined; fields?: string[] | undefined }) => {
				AuthGuard.require(hasAuth, 'get_wishlist');

				return Projections.projectWishlist(await api.wishlist.get(), {
					detail: input.detail,
					fields: input.fields,
				});
			},
			inputSchema: z.object(projectionFields),
			name: 'get_wishlist',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the signed-in account preferred printings with pagination and a name filter.',
			handler: async (input: PreferredPrintingsPageInput) => {
				AuthGuard.require(hasAuth, 'list_preferred_printings');
				const { detail, fields, ...options } = input;

				return Projections.projectPreferredPrintingsPage(await api.wishlist.preferredPrintings(options), {
					detail,
					fields,
				});
			},
			inputSchema: preferredPrintingsPageSchema,
			name: 'list_preferred_printings',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'Read the preferred printing of one card by uniqueCardId as a compact card edition.',
			handler: async (input: PreferredPrintingInput) => {
				AuthGuard.require(hasAuth, 'get_preferred_printing');

				return Projections.projectCardEdition(await api.wishlist.preferredPrinting(input.uniqueCardId), {
					detail: input.detail,
					fields: input.fields,
				});
			},
			inputSchema: preferredPrintingSchema,
			name: 'get_preferred_printing',
		});
	}
}

export default WishlistTools;
