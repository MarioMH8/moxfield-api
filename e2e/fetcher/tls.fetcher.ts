import process from 'node:process';

import type { FetcherType } from '../../src/fetcher';
import { browserHeaderOrder } from '../../src/fetcher/browser-headers';
import serializeRequestBody from './body';

interface TlsResponse {
	body: string;
	headers?: Record<string, string>;
	status: number;
}

interface TlsRequestOptions {
	body?: string | Uint8Array | undefined;
	headerOrder?: string[] | undefined;
	headers?: Record<string, string>;
}

interface TlsSession {
	close(): Promise<void>;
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

const MODULE_NAME = 'node-tls-client';

async function loadTlsClient(): Promise<TlsClientModule | undefined> {
	try {
		return (await import(MODULE_NAME)) as TlsClientModule;
	} catch {
		return undefined;
	}
}

async function request(
	session: TlsSession,
	method: string,
	url: string,
	options: TlsRequestOptions
): Promise<TlsResponse> {
	switch (method) {
		case 'DELETE': {
			return session.delete(url, options);
		}
		case 'GET': {
			return session.get(url, options);
		}
		case 'PATCH': {
			return session.patch(url, options);
		}
		case 'POST': {
			return session.post(url, options);
		}
		case 'PUT': {
			return session.put(url, options);
		}
		default: {
			throw new TypeError(`Unsupported TLS fetcher method: ${method}`);
		}
	}
}

/**
 * Optional transport backed by `node-tls-client`, which mimics Chrome's TLS
 * fingerprint. It is not a dependency of the package: install it locally with
 * `bun add -d node-tls-client` when the system curl cannot pass Cloudflare.
 */
export default async function createTlsFetcher(): Promise<FetcherType | undefined> {
	const client = await loadTlsClient();

	if (client === undefined) {
		return undefined;
	}

	const requestedProfile = process.env['MOXFIELD_TLS_PROFILE']?.trim();
	const profile = requestedProfile === undefined || requestedProfile === '' ? 'chrome_150' : requestedProfile;
	const identifier = client.ClientIdentifier[profile];
	if (identifier === undefined) {
		throw new Error(`Unknown MOXFIELD_TLS_PROFILE: ${profile}`);
	}
	const proxyUrl = process.env['MOXFIELD_PROXY_URL']?.trim();
	await client.initTLS();
	const session = new client.Session({
		clientIdentifier: identifier,
		...(proxyUrl !== undefined && proxyUrl !== '' && { proxy: proxyUrl }),
	});

	return (async (input: Request | string | URL, init?: RequestInit) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const method = (init?.method ?? 'GET').toUpperCase();
		const headers = new Headers(init?.headers);
		const { body } = await serializeRequestBody(init?.body, headers);
		const response = await request(session, method, url, {
			body,
			headerOrder: browserHeaderOrder(headers),
			headers: Object.fromEntries(headers),
		});
		const isBodyless = response.status === 204 || response.status === 205 || response.status === 304;

		return new Response(isBodyless ? undefined : response.body, {
			headers: response.headers ?? {},
			status: response.status,
		});
	}) as FetcherType;
}
