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
			'test/fixtures/**',
			'src/schemas/output/**/*.types.ts',
			'src/schemas/output/date-keys.ts',
			'src/schemas/output/parity.ts',
			'src/schemas/output/types.ts',
		],
	}
);
