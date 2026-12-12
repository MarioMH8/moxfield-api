import hexadrop from '@hexadrop/eslint-config';

// Recorded API payloads are data, not source, so they stay out of the lint run.
export default hexadrop(
	{},
	{
		ignores: ['src/api/commander/fixtures/**', 'src/api/deck-list/fixtures/**', 'src/api/hubs/fixtures/**'],
	}
);
