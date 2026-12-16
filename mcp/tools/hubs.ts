import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type MoxfieldApi from '../../src';
import Projections from './projections';
import ToolRegistrar from './register';
import { paginationFields, projectionFields } from './schemas';

class HubTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Moxfield deck hubs with pagination and an optional case-insensitive name filter.',
			handler: async (input: {
				detail?: 'full' | 'summary' | undefined;
				fields?: string[] | undefined;
				filter?: string | undefined;
				pageNumber?: number | undefined;
				pageSize?: number | undefined;
			}) => {
				const { detail, fields, ...options } = input;
				const page = await api.hubs.list(options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectHubItem(value));
			},
			inputSchema: z.object({
				...paginationFields,
				...projectionFields,
				filter: z.string().optional().describe('Case-insensitive substring match on the hub name.'),
			}),
			name: 'list_hubs',
		});
	}
}

export default HubTools;
