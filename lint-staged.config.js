/**
 * @filename: lint-staged.config.js
 * @type {import('lint-staged').Configuration}
 */
const config = {
	'*': 'bun run lint:fix',
	/*
	 * The `test/` tree is opt-in (`bun run test:integration`) and needs network
	 * access, so the pre-commit hook only runs the unit suite.
	 */
	'src/**/*.test.ts': 'bun run test',
};

export default config;
