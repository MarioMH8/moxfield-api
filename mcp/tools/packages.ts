import type {
	default as MoxfieldApi,
	PackageCreateOptions,
	PackageSearchOptions,
	PackageSearchView,
} from '@lib/moxfield-api';
import PackageCreateOptionsSchema from '@lib/schemas/input/packages/package-create-options.schema';
import PackageSearchOptionsSchema from '@lib/schemas/input/packages/package-search-options.schema';
import PackageSearchViewSchema from '@lib/schemas/input/packages/package-search-view.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import AuthGuard from './auth-guard';
import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

type SearchPackagesInput = PackageSearchOptions &
	ProjectionInput & {
		view?: PackageSearchView | undefined;
	};

const packageIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Internal package id: the `id` field from search_packages or list_packages, not `publicId`.');
const packagePublicIdField = z
	.string()
	.trim()
	.min(1)
	.describe('Package public id: the `publicId` field from search_packages or list_packages.');

const searchPackagesSchema = PackageSearchOptionsSchema.extend({
	...projectionFields,
	view: PackageSearchViewSchema.optional().describe(
		'Search view: sfw (default), all, liked, followed, bookmarked or personal. The last four need a session.'
	),
});

class PackageTools {
	static register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Search Moxfield packages in a public or account view. Returns compact package summaries by default.',
			handler: async (input: SearchPackagesInput) => {
				const { detail, fields, view = 'sfw', ...options } = input;
				if (view !== 'all' && view !== 'sfw') {
					AuthGuard.require(hasAuth, 'search_packages');
				}
				const page = await api.packages.search(view, options);

				return Projections.projectPage(page, { detail, fields }, value =>
					Projections.projectDeckSearchItem(value)
				);
			},
			inputSchema: searchPackagesSchema,
			name: 'search_packages',
		});

		ToolRegistrar.register(server, {
			description: 'Create a new Moxfield package with the provided name, description and board text.',
			handler: async (input: PackageCreateOptions) => {
				AuthGuard.require(hasAuth, 'create_package');
				await api.packages.create(input);

				return { success: true };
			},
			inputSchema: PackageCreateOptionsSchema,
			name: 'create_package',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Apply one Moxfield package to a deck by their public ids.',
			handler: async (input: { deckPublicId: string; publicId: string }) => {
				AuthGuard.require(hasAuth, 'apply_package');
				await api.packages.apply(input.publicId, input.deckPublicId);

				return { success: true };
			},
			inputSchema: z.object({
				deckPublicId: packagePublicIdField.describe('Public deck id that receives the package.'),
				publicId: packagePublicIdField.describe('Package public id to apply.'),
			}),
			name: 'apply_package',
		});

		ToolRegistrar.register(server, {
			description: 'Pin one package in the signed-in account by internal id.',
			handler: async (input: { packageId: string }) => {
				AuthGuard.require(hasAuth, 'pin_package');
				await api.packages.pin(input.packageId);

				return { success: true };
			},
			inputSchema: z.object({ packageId: packageIdField }),
			name: 'pin_package',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Unpin one package in the signed-in account by internal id.',
			handler: async (input: { packageId: string }) => {
				AuthGuard.require(hasAuth, 'unpin_package');
				await api.packages.unpin(input.packageId);

				return { success: true };
			},
			inputSchema: z.object({ packageId: packageIdField }),
			name: 'unpin_package',
		});

		ToolRegistrar.register(server, {
			annotations: { destructiveHint: true },
			description: 'Rewrite the order of pinned packages using internal package ids.',
			handler: async (input: { packageIds: string[] }) => {
				AuthGuard.require(hasAuth, 'reorder_pinned_packages');
				await api.packages.reorderPins(input.packageIds);

				return { success: true };
			},
			inputSchema: z.object({
				packageIds: z.array(packagePublicIdField).describe('Package public ids in pinned order.'),
			}),
			name: 'reorder_pinned_packages',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the signed-in account owned and liked packages with their pinned package ids.',
			handler: async (input: ProjectionInput) => {
				AuthGuard.require(hasAuth, 'list_packages');

				return Projections.projectPackageList(await api.packages.list(), input);
			},
			inputSchema: z.object(projectionFields),
			name: 'list_packages',
		});
	}
}

export default PackageTools;
