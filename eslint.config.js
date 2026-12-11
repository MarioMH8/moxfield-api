import hexadrop from '@hexadrop/eslint-config';

/*
 * Recorded API payloads are data, not source, so they stay out of the lint run.
 * The schema types, the date keys and the parity guard are generated from the
 * schemas by `bun run types:generate`; the drift check owns their formatting.
 */
export default hexadrop(
	{},
	{
		ignores: [
			'src/api/deck-list/fixtures/**',
			'src/schema/**/*.types.ts',
			'src/schema/date-keys.ts',
			'src/schema/parity.ts',
			'src/schema/types.ts',
		],
	}
);
