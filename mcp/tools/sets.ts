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

interface GetSetInput extends ProjectionInput {
	code: string;
}

const projectionInput = { ...projectionFields };

const lookupSetSchema = z.object({
	...projectionFields,
	code: z.string().trim().min(1).describe('Set code (`abbreviation`), for example lea.'),
});

class SetTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List every Moxfield set with a compact summary; use detail="full" or fields for raw set records.',
			handler: async (input: ProjectionInput) => Projections.projectSetList(await api.sets.list(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_sets',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List the upcoming Moxfield sets with a compact summary; use detail="full" or fields for raw set records.',
			handler: async (input: ProjectionInput) => Projections.projectSetList(await api.sets.upcoming(), input),
			inputSchema: z.object(projectionInput),
			name: 'list_upcoming_sets',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Read one set and its cards by set code; returns compact card summaries by default and accepts fields to pick card fields or detail="full" for raw payloads.',
			handler: async (input: GetSetInput) => {
				const { cards, set } = await api.sets.get(input.code);
				if (input.detail === 'full') {
					return { cards, set };
				}

				return {
					cards: Projections.projectCardList(cards, { fields: input.fields }),
					set: Projections.projectSetSummary(set),
				};
			},
			inputSchema: lookupSetSchema,
			name: 'get_set',
		});
	}
}

export default SetTools;
