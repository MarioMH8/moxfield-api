import process from 'node:process';

import type { HttpRequestEventMap, Interceptor } from '@mswjs/interceptors';
import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import type { WebSocketEventMap } from '@mswjs/interceptors/WebSocket';
import { afterAll, afterEach } from 'bun:test';
import type { NetworkApi } from 'msw/experimental';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

import { defaultHandlers, resetRequests } from './fixtures';

/*
 * Bun cannot load the Node interceptor: `msw/node` evaluates `llhttp.wasm` and
 * crashes with `CompileError: WebAssembly.Module doesn't parse`. The test
 * network therefore uses the web `fetch` interceptor, and `msw/node` must never
 * be imported here.
 *
 * This module is preloaded by `bunfig.toml`, so it runs before any test file is
 * evaluated. The API modules build their fetcher at module scope and capture
 * `globalThis.fetch` when they are evaluated, so enabling interception here
 * means a plain static `import MoxfieldApi from '../src'` already sees it.
 *
 * `MOXFIELD_INTEGRATION=1` (set by `test:integration`) skips the interception so
 * the live contract test in `test/moxfield-api.integration.ts` reaches the real API.
 */
type TestNetwork = NetworkApi<[InterceptorSource]>;

/*
 * `InterceptorSource` types its interceptors against the HTTP and WebSocket
 * event maps at once. A single-protocol interceptor is structurally compatible
 * at runtime, but its generic parameter is invariant, hence the widening cast.
 */
type SourceInterceptor = Interceptor<HttpRequestEventMap | WebSocketEventMap>;

function sourceInterceptor(): SourceInterceptor {
	return new FetchInterceptor() as unknown as SourceInterceptor;
}

/**
 * Builds a network that intercepts `fetch` only and fails loudly on requests
 * that no handler matches.
 */
function createNetwork(): TestNetwork {
	return defineNetwork({
		context: { quiet: true },
		handlers: [],
		onUnhandledFrame: 'error',
		sources: [new InterceptorSource({ interceptors: [sourceInterceptor()] })],
	});
}

const isIntegration = process.env['MOXFIELD_INTEGRATION'] === '1';

const network = createNetwork();

if (!isIntegration) {
	/*
	 * `InterceptorSource` reports a synchronous lifecycle in the network types,
	 * but the network API allows sources to enable asynchronously, so the result
	 * is awaited here instead of assuming it is always synchronous.
	 */
	await (network.enable as unknown as () => Promise<void>)();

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
		await (network.disable as unknown as () => Promise<void>)();
	});
}

export default network;
