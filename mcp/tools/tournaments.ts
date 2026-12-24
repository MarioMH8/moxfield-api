import type { default as MoxfieldApi, TournamentListOptions } from '@lib/moxfield-api';
import TournamentListOptionsSchema from '@lib/schemas/input/tournaments/tournament-list-options.schema';
import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import Projections from './projections';
import ToolRegistrar from './register';
import { projectionFields } from './schemas';

const listTournamentsSchema = TournamentListOptionsSchema.extend(projectionFields);

interface ProjectionInput {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

type ListTournamentsInput = ProjectionInput & TournamentListOptions;

const tournamentIdField = z.string().trim().min(1).describe('Tournament id: the `id` field from list_tournaments.');

class TournamentTools {
	static register(server: McpServer, api: MoxfieldApi): void {
		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'List Moxfield tournaments with optional format, date and player filters. Returns compact tournament summaries by default.',
			handler: async (input: ListTournamentsInput) => {
				const { detail, fields, ...options } = input;
				const page = await api.tournaments.list(options);

				return Projections.projectTournamentPage(page, { detail, fields });
			},
			inputSchema: listTournamentsSchema,
			name: 'list_tournaments',
		});

		ToolRegistrar.register(server, {
			annotations: { readOnlyHint: true },
			description:
				'Read one Moxfield tournament by id with its participating decks and records; compact by default, with detail="full" or fields for the raw payload.',
			handler: async (input: ProjectionInput & { id: string }) =>
				Projections.projectTournamentDetail(await api.tournaments.get(input.id), input),
			inputSchema: z.object({
				...projectionFields,
				id: tournamentIdField,
			}),
			name: 'get_tournament',
		});
	}
}

export default TournamentTools;
