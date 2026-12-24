import type { default as MoxfieldApi, PackageSearchOptions, PackageSearchView } from '@lib/moxfield-api';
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
