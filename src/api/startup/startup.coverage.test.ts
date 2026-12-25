import { anonymousStartup } from '@test/fixtures';
import { createStrictApi, requestedUrl, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { AnonymousStartupSchema } from '../../schemas/output';

const api = createStrictApi().startup;

describe('anonymous startup coverage on the strict entrypoint', () => {
	it('validates allLists and commanderBrackets on strict', async () => {
		const startup = await api.anonymous();

		expect(requestedUrl(0).pathname).toBe('/v1/startup/anonymous');
		expect(startup.allLists).toEqual(anonymousStartup.allLists);
		expect(startup.commanderBrackets).toEqual(anonymousStartup.commanderBrackets);
	});
});

describe('anonymous startup schema and fixture', () => {
	it('parses the recorded payload', () => {
		expect(AnonymousStartupSchema.safeParse(anonymousStartup).success).toBe(true);
	});

	it('rejects missing or unknown fields', () => {
		expect(AnonymousStartupSchema.safeParse(without(anonymousStartup, 'allLists')).success).toBe(false);
		expect(AnonymousStartupSchema.safeParse(without(anonymousStartup, 'commanderBrackets')).success).toBe(false);
		expect(AnonymousStartupSchema.safeParse({ ...anonymousStartup, extra: true }).success).toBe(false);
		expect(
			AnonymousStartupSchema.safeParse({
				...anonymousStartup,
				commanderBrackets: without(anonymousStartup.commanderBrackets, 'rulesVersion'),
			}).success
		).toBe(false);
	});
});
