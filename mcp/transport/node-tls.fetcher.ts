import { browserHeaderOrder } from '@lib/fetcher/browser-headers';

import RequestBodySerializer from './body';

type FetcherType = typeof fetch;

interface TlsResponse {
	body: string;
	headers?: Record<string, string | string[] | undefined> | undefined;
	status: number;
}

interface TlsRequestOptions {
	body?: string | Uint8Array | undefined;
	headerOrder?: string[] | undefined;
	headers?: Record<string, string>;
}

interface TlsSession {
	close(): Promise<string>;
	delete(url: string, options?: TlsRequestOptions): Promise<TlsResponse>;
	get(url: string, options?: TlsRequestOptions): Promise<TlsResponse>;
	patch(url: string, options?: TlsRequestOptions): Promise<TlsResponse>;
	post(url: string, options?: TlsRequestOptions): Promise<TlsResponse>;
	put(url: string, options?: TlsRequestOptions): Promise<TlsResponse>;
}

interface TlsClientModule {
	ClientIdentifier: Record<string, string>;
	Session: new (options: { clientIdentifier: string; proxy?: string }) => TlsSession;
	initTLS(): Promise<void>;
}

type ModuleLoader = () => Promise<unknown>;

interface CreateNodeTlsFetcherOptions {
	clientIdentifier?: string | undefined;
	load?: ModuleLoader | undefined;
	proxyUrl?: string | undefined;
}

const MODULE_NAME = 'node-tls-client';

/**
 * `fetch`-shaped transport backed by `node-tls-client`, which mimics Chrome's
 * TLS fingerprint and passes Cloudflare outside a browser. It imports the
 * optional peer dynamically and never falls back to the global `fetch`.
 */
class NodeTlsFetcher {
	static readonly DEFAULT_CLIENT_IDENTIFIER = 'chrome_150';

	static readonly MISSING_PEER_MESSAGE =
		'node-tls-client is required by the Moxfield MCP server (Cloudflare rejects the Node fetch TLS fingerprint). ' +
		'Install the optional peer with `bun add node-tls-client`, or run the binary as ' +
		'`npx -y -p moxfield-api -p @modelcontextprotocol/server -p node-tls-client moxfield-api-mcp`.';

	readonly fetcher: FetcherType;

	private constructor(private readonly session: TlsSession) {
		this.fetcher = (async (input: Request | string | URL, init?: RequestInit) =>
			await NodeTlsFetcher.request(this.session, input, init)) as FetcherType;
	}

	static async create(options: CreateNodeTlsFetcherOptions = {}): Promise<NodeTlsFetcher> {
		const client = await this.loadClientModule(options.load ?? (() => this.defaultLoader()));

		const identifier = options.clientIdentifier ?? this.DEFAULT_CLIENT_IDENTIFIER;
		const profile = client.ClientIdentifier[identifier];
		if (profile === undefined) {
			throw new Error(`Unknown node-tls-client profile: ${identifier}`);
		}
		await client.initTLS();
		const session = new client.Session({
			clientIdentifier: profile,
			...(options.proxyUrl !== undefined && options.proxyUrl !== '' && { proxy: options.proxyUrl }),
		});

		return new NodeTlsFetcher(session);
	}

	private static async defaultLoader(): Promise<unknown> {
		return await import(MODULE_NAME);
	}

	private static isTlsClientModule(value: unknown): value is TlsClientModule {
		if (typeof value !== 'object' || value === null) {
			return false;
		}
		const candidate = value as Partial<Record<keyof TlsClientModule, unknown>>;
		const identifiers = candidate.ClientIdentifier;

		return (
			typeof candidate.initTLS === 'function' &&
			typeof candidate.Session === 'function' &&
			typeof identifiers === 'object' &&
			identifiers !== null &&
			Object.keys(identifiers).length > 0
		);
	}

	private static async loadClientModule(load: ModuleLoader): Promise<TlsClientModule> {
		let loaded: unknown;
		try {
			loaded = await load();
		} catch {
			throw new Error(this.MISSING_PEER_MESSAGE);
		}

		return this.unwrapModule(loaded);
	}

	private static async request(
		session: TlsSession,
		input: Request | string | URL,
		init: RequestInit | undefined
	): Promise<Response> {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const method = this.requestMethod(input, init);
		const headers = this.requestHeaders(input, init);
		const serialized = await RequestBodySerializer.serialize(init?.body, headers);
		const response = await this.send(session, method, url, {
			body: serialized.body,
			headerOrder: browserHeaderOrder(headers),
			headers: Object.fromEntries(headers),
		});
		const isBodyless = response.status === 204 || response.status === 205 || response.status === 304;

		return new Response(isBodyless ? undefined : response.body, {
			headers: this.responseHeaders(response.headers),
			status: response.status,
		});
	}

	private static requestHeaders(input: Request | string | URL, init: RequestInit | undefined): Headers {
		if (init?.headers !== undefined) {
			return new Headers(init.headers);
		}
		if (input instanceof Request) {
			return new Headers(input.headers);
		}

		return new Headers();
	}

	private static requestMethod(input: Request | string | URL, init: RequestInit | undefined): string {
		if (init?.method !== undefined) {
			return init.method.toUpperCase();
		}
		if (input instanceof Request) {
			return input.method.toUpperCase();
		}

		return 'GET';
	}

	private static responseHeaders(headers: TlsResponse['headers']): Headers {
		const normalized = new Headers();
		const entries = Object.entries(headers ?? {});
		for (const [name, value] of entries) {
			if (value === undefined) {
				continue;
			}
			normalized.set(name, Array.isArray(value) ? value.join(', ') : value);
		}

		return normalized;
	}

	private static async send(
		session: TlsSession,
		method: string,
		url: string,
		options: TlsRequestOptions
	): Promise<TlsResponse> {
		switch (method) {
			case 'DELETE': {
				return await session.delete(url, options);
			}
			case 'GET': {
				return await session.get(url, options);
			}
			case 'PATCH': {
				return await session.patch(url, options);
			}
			case 'POST': {
				return await session.post(url, options);
			}
			case 'PUT': {
				return await session.put(url, options);
			}
			default: {
				throw new TypeError(`Unsupported MCP TLS fetcher method: ${method}`);
			}
		}
	}

	private static unwrapModule(loaded: unknown): TlsClientModule {
		if (this.isTlsClientModule(loaded)) {
			return loaded;
		}
		if (typeof loaded === 'object' && loaded !== null && 'default' in loaded) {
			const nested = (loaded as { default?: unknown }).default;
			if (this.isTlsClientModule(nested)) {
				return nested;
			}
		}

		throw new Error(this.MISSING_PEER_MESSAGE);
	}

	async close(): Promise<void> {
		await this.session.close();
	}
}

export default NodeTlsFetcher;
export type { CreateNodeTlsFetcherOptions, ModuleLoader };
