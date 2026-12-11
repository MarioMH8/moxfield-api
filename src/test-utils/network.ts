import type { HttpRequestEventMap, Interceptor } from '@mswjs/interceptors';
import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import type { WebSocketEventMap } from '@mswjs/interceptors/WebSocket';
import type { NetworkApi } from 'msw/experimental';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

/*
 * Bun cannot load the Node interceptor: `msw/node` evaluates `llhttp.wasm` and
 * crashes with `CompileError: WebAssembly.Module doesn't parse`. The tests use
 * the experimental network API on top of the web `fetch` interceptor instead,
 * so `msw/node` must never be imported from the test suites.
 */
type TestNetwork = NetworkApi<[InterceptorSource]>;

/*
 * `InterceptorSource` types its interceptors against the HTTP and WebSocket
 * event maps at once. A single-protocol interceptor is structurally compatible
 * at runtime, but its generic parameter is invariant, hence the widening cast.
 */
type SourceInterceptor = Interceptor<HttpRequestEventMap | WebSocketEventMap>;

function fetchInterceptor(): SourceInterceptor {
	return new FetchInterceptor() as unknown as SourceInterceptor;
}

/**
 * Builds a network that intercepts `fetch` only, and fails loudly on requests
 * that no handler matches.
 */
function createTestNetwork(): TestNetwork {
	return defineNetwork({
		context: { quiet: true },
		handlers: [],
		onUnhandledFrame: 'error',
		sources: [new InterceptorSource({ interceptors: [fetchInterceptor()] })],
	});
}

/**
 * Builds the network and enables it. Call it before importing any module that
 * captures `fetch` at evaluation time (the API modules build their fetcher at
 * module scope).
 *
 * `InterceptorSource` reports a synchronous lifecycle in the network types, but
 * the network API allows sources to enable asynchronously, so the result is
 * awaited here instead of assuming it is always synchronous.
 */
async function enableTestNetwork(): Promise<TestNetwork> {
	const network = createTestNetwork();
	await (network.enable as unknown as () => Promise<void>)();

	return network;
}

/**
 * Tears the network down, awaiting the result for the same reason as
 * `enableTestNetwork`.
 */
async function disableTestNetwork(network: TestNetwork): Promise<void> {
	await (network.disable as unknown as () => Promise<void>)();
}

export { createTestNetwork, disableTestNetwork, enableTestNetwork, type TestNetwork };
