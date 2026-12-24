import type { default as MoxfieldApi } from '@lib/moxfield-api';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

class StartupTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Read the public Moxfield bootstrap payload: Commander card lists and bracket rules. Compact counts by default; detail="full" or fields returns the raw data.',
			handler: async (input: ProjectionInput) =>
				Projections.projectAnonymousStartup(await api.startup.anonymous(), input),
			inputSchema: z.object(projectionFields),
			name: 'get_anonymous_startup',
		});
	}
}

export default StartupTools;
