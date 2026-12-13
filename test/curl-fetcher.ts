import { execFileSync } from 'node:child_process';

const CURL = 'curl';
const MAX_BUFFER = 64 * 1024 * 1024;

/**
 * `fetch`-shaped transport backed by the system `curl`.
 *
 * Cloudflare rejects the TLS fingerprint of Bun and Node `fetch` with `403
 * text/html`, while curl's handshake passes. This keeps the live integration
 * suite runnable without adding a native dependency to the package.
 */
export const curlFetcher = ((input: Request | string | URL, init?: RequestInit) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	const method = init?.method ?? 'GET';
	const curlArguments = ['-sS', '--max-time', '30', '-o', '-', '-w', '\n%{http_code}', '-X', method];
	const headers = new Headers(init?.headers);

	for (const [name, value] of headers) {
		curlArguments.push('-H', `${name}: ${value}`);
	}

	curlArguments.push(url);

	const output = execFileSync(CURL, curlArguments, { maxBuffer: MAX_BUFFER }).toString('utf8');
	const separator = output.lastIndexOf('\n');
	const body = output.slice(0, separator);
	const status = Number.parseInt(output.slice(separator + 1), 10);
	const isBodyless = status === 204 || status === 205 || status === 304;

	return Promise.resolve(new Response(isBodyless || body === '' ? undefined : body, { status }));
}) as typeof fetch;

export default curlFetcher;
