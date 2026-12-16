import type { default as MoxfieldApi, HubListOptions } from '@lib/moxfield-api';
import HubListOptionsSchema from '@lib/schemas/input/hubs/hub-list-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const listHubsSchema = HubListOptionsSchema.extend(projectionFields);
type ListHubsInput = HubListOptions & {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
};

class HubTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description: 'List the Moxfield deck hubs with pagination and an optional case-insensitive name filter.',
			handler: async (input: ListHubsInput) => {
				const { detail, fields, ...options } = input;
				const page = await api.hubs.list(options);

				return Projections.projectPage(page, { detail, fields }, value => Projections.projectHubItem(value));
			},
			inputSchema: listHubsSchema,
			name: 'list_hubs',
		});
	}
}

export default HubTools;
