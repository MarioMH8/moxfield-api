import { captureError } from '@test/support';
import { describe, expect, it } from 'bun:test';

import NodeTlsFetcher from './node-tls.fetcher';

interface RecordedCall {
	body?: string | Uint8Array | undefined;
	headerOrder?: string[] | undefined;
	headers?: Record<string, string> | undefined;
	method: string;
	options?: unknown;
	url: string;
}

function fakeTlsClient() {
	const calls: RecordedCall[] = [];
	let initCalls = 0;
	let isClosed = false;
	let status = 200;
	let body = '{"ok":true}';
	let headers: Record<string, string | string[]> = { 'content-type': 'application/json' };

	class FakeSession {
		constructor(options: Record<string, unknown>) {
			calls.push({ method: 'session', options, url: '' });
		}

		async close(): Promise<string> {
			isClosed = true;
			await Promise.resolve();

			return '{"success":true}';
		}

		async delete(url: string, options?: Record<string, unknown>): Promise<unknown> {
			const result = await this.reply('DELETE', url, options);

			return result;
		}

		async get(url: string, options?: Record<string, unknown>): Promise<unknown> {
			const result = await this.reply('GET', url, options);

			return result;
		}

		async patch(url: string, options?: Record<string, unknown>): Promise<unknown> {
			const result = await this.reply('PATCH', url, options);

			return result;
		}

		async post(url: string, options?: Record<string, unknown>): Promise<unknown> {
			const result = await this.reply('POST', url, options);

			return result;
		}

		async put(url: string, options?: Record<string, unknown>): Promise<unknown> {
			const result = await this.reply('PUT', url, options);

			return result;
		}

		private async reply(method: string, url: string, options?: Record<string, unknown>): Promise<unknown> {
			await Promise.resolve();
			calls.push({
				body: options?.['body'] as string | Uint8Array | undefined,
				headerOrder: options?.['headerOrder'] as string[] | undefined,
				headers: options?.['headers'] as Record<string, string> | undefined,
				method,
				url,
			});

			return { body, headers, status };
		}
	}

	const module = {
		ClientIdentifier: { chrome_150: 'chrome_150', chrome_152: 'chrome_152' },
		initTLS: () => {
			initCalls += 1;

			return Promise.resolve();
		},
		Session: FakeSession,
	};

	return {
		calls,
		get closed() {
			return isClosed;
		},
		get initCalls() {
			return initCalls;
		},
		module,
		setResponse(next: { body?: string; headers?: Record<string, string | string[]>; status?: number }) {
			status = next.status ?? status;
			body = next.body ?? body;
			headers = next.headers ?? headers;
		},
	};
}

describe('node-tls MCP transport', () => {
	it('reports the missing optional peer with an actionable command', async () => {
		const rejected = await captureError(() =>
			NodeTlsFetcher.create({ load: () => Promise.reject(new Error('not found')) })
		);
		const missing = await captureError(() => NodeTlsFetcher.create({ load: () => Promise.resolve({}) }));

		expect((rejected as Error).message).toBe(NodeTlsFetcher.MISSING_PEER_MESSAGE);
		expect((missing as Error).message).toBe(NodeTlsFetcher.MISSING_PEER_MESSAGE);
		expect(NodeTlsFetcher.MISSING_PEER_MESSAGE).toContain('-p node-tls-client');
	});

	it('initializes TLS, sends requests and closes the session', async () => {
		const tls = fakeTlsClient();
		const transport = await NodeTlsFetcher.create({ load: () => Promise.resolve(tls.module) });

		expect(tls.initCalls).toBe(1);
		expect(tls.calls[0]).toEqual({
			method: 'session',
			options: { clientIdentifier: 'chrome_150' },
			url: '',
		});

		const response = await transport.fetcher('https://api2.moxfield.com/v3/decks/all/id', {
			headers: { Authorization: 'Bearer token' },
			method: 'GET',
		});
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ ok: true });
		expect(tls.calls[1]).toMatchObject({
			headers: { authorization: 'Bearer token' },
			method: 'GET',
			url: 'https://api2.moxfield.com/v3/decks/all/id',
		});
		expect(tls.calls[1]?.headerOrder).toEqual(['authorization']);

		await transport.close();
		expect(tls.closed).toBe(true);
	});

	it('passes the configured proxy to the TLS session', async () => {
		const tls = fakeTlsClient();
		const transport = await NodeTlsFetcher.create({
			load: () => Promise.resolve(tls.module),
			proxyUrl: 'socks5://127.0.0.1:1080',
		});

		expect(tls.calls[0]?.options).toEqual({ clientIdentifier: 'chrome_150', proxy: 'socks5://127.0.0.1:1080' });
		await transport.close();
	});

	it('supports a custom TLS profile and rejects unknown profiles', async () => {
		const tls = fakeTlsClient();
		const transport = await NodeTlsFetcher.create({
			clientIdentifier: 'chrome_152',
			load: () => Promise.resolve(tls.module),
		});
		expect(tls.calls[0]?.options).toEqual({ clientIdentifier: 'chrome_152' });
		await transport.close();

		const unknown = await captureError(() =>
			NodeTlsFetcher.create({ clientIdentifier: 'does_not_exist', load: () => Promise.resolve(tls.module) })
		);
		expect((unknown as Error).message).toBe('Unknown node-tls-client profile: does_not_exist');
	});

	it('maps methods and serializes string, URLSearchParams, Blob and FormData bodies', async () => {
		const tls = fakeTlsClient();
		const transport = await NodeTlsFetcher.create({ load: () => Promise.resolve({ default: tls.module }) });

		await transport.fetcher('https://example.test/a', { body: 'plain', method: 'POST' });
		await transport.fetcher('https://example.test/b', { body: new URLSearchParams({ a: '1' }), method: 'PUT' });
		await transport.fetcher('https://example.test/c', { body: new Blob(['bin']), method: 'PATCH' });
		const form = new FormData();
		form.append('file', new Blob(['decklist']), 'deck.txt');
		await transport.fetcher('https://example.test/d', { body: form, method: 'POST' });
		await transport.fetcher('https://example.test/e', { method: 'DELETE' });

		const requests = tls.calls.slice(1);
		expect(requests.map(call => call.method)).toEqual(['POST', 'PUT', 'PATCH', 'POST', 'DELETE']);
		expect(requests[0]?.body).toBe('plain');
		expect(requests[1]?.body).toBe('a=1');
		expect(requests[1]?.headers?.['content-type']).toContain('application/x-www-form-urlencoded');
		expect(requests[2]?.body).toBeInstanceOf(Uint8Array);
		expect(requests[3]?.body).toBeInstanceOf(Uint8Array);
		expect(requests[3]?.headers?.['content-type']).toContain('multipart/form-data');
	});

	it('returns bodyless responses and rejects unsupported methods', async () => {
		const tls = fakeTlsClient();
		const transport = await NodeTlsFetcher.create({ load: () => Promise.resolve(tls.module) });

		tls.setResponse({ body: '', headers: {}, status: 204 });
		const response = await transport.fetcher('https://example.test/empty', { method: 'GET' });
		expect(response.status).toBe(204);
		expect(await response.text()).toBe('');

		const error = await captureError(() => transport.fetcher('https://example.test/head', { method: 'HEAD' }));
		expect((error as Error).message).toBe('Unsupported MCP TLS fetcher method: HEAD');
	});
});
