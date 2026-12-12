import process from 'node:process';

import { afterAll, afterEach } from 'bun:test';

import { createTestNetwork, disableTestNetwork, enableTestNetwork } from '../src/test-utils/network';
import { defaultHandlers, resetRequests } from './fixtures';

/*
 * This module is preloaded by `bunfig.toml`, so it runs before any test file is
 * evaluated. The API modules build their fetcher at module scope, but they only
 * capture `globalThis.fetch` when they are evaluated, so enabling interception
 * here means a plain static `import MoxfieldApi from '../src'` already sees it.
 *
 * `MOXFIELD_INTEGRATION=1` (set by `test:integration`) skips the interception so
 * the live contract test in `test/moxfield-api.test.ts` reaches the real API.
 */
const isIntegration = process.env['MOXFIELD_INTEGRATION'] === '1';

/*
 * The integration run needs the same module shape without interception, so the
 * network is created but never enabled, and never disabled either.
 */
const network = isIntegration ? createTestNetwork() : await enableTestNetwork();

if (!isIntegration) {
	/*
	 * `resetHandlers(handlers)` installs the defaults as the *initial* set, which
	 * is what the per-test `resetHandlers()` restores. `use()` would register
	 * them as runtime handlers instead, and the same reset would drop them.
	 */
	network.resetHandlers(...defaultHandlers);

	afterEach(() => {
		network.resetHandlers();
		resetRequests();
	});

	afterAll(async () => {
		await disableTestNetwork(network);
	});
}

export { isIntegration, network };
