import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import process from 'node:process';

import serializeRequestBody from './body';

const CURL = 'curl';
const MAX_BUFFER = 64 * 1024 * 1024;
const META_MARKER = '\n--moxfield-meta--\n';

/**
 * `fetch`-shaped transport backed by the system `curl`.
 *
 * Cloudflare rejects the TLS fingerprint of Bun and Node `fetch` with `403
 * text/html`, while curl's handshake passes. This keeps the live integration
 * suite runnable without adding a native dependency to the package.
 */
export const curlFetcher = (async (input: Request | string | URL, init?: RequestInit) => {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
	const method = init?.method ?? 'GET';
	const curlArguments = [
		'-sS',
		'--max-time',
		'30',
		'-o',
		'-',
		'-w',
		// eslint-disable-next-line unicorn/no-incorrect-template-string-interpolation -- curl write-out format, not a template literal
		`${META_MARKER}%{http_code}\n%{content_type}`,
		'-X',
		method,
	];
	const proxyUrl = process.env['MOXFIELD_PROXY_URL']?.trim();
	if (proxyUrl !== undefined && proxyUrl !== '') {
		curlArguments.push('-x', proxyUrl);
	}
	const headers = new Headers(init?.headers);
	const { body } = await serializeRequestBody(init?.body, headers);

	for (const [name, value] of headers) {
		curlArguments.push('-H', `${name}: ${value}`);
	}

	curlArguments.push(url);

	let requestBody: Buffer | string | undefined;
	if (body !== undefined) {
		requestBody = typeof body === 'string' ? body : Buffer.from(body);
	}
	const options =
		requestBody === undefined ? { maxBuffer: MAX_BUFFER } : { input: requestBody, maxBuffer: MAX_BUFFER };
	const text = execFileSync(CURL, curlArguments, options).toString('utf8');
	const metaStart = text.lastIndexOf(META_MARKER);
	const responseBody = text.slice(0, metaStart);
	const [rawStatus = '', contentType = ''] = text.slice(metaStart + META_MARKER.length).split('\n', 2);
	const status = Number.parseInt(rawStatus, 10);
	const isBodyless = status === 204 || status === 205 || status === 304;
	const responseHeaders = contentType === '' ? undefined : { 'content-type': contentType };

	return new Response(isBodyless || responseBody === '' ? undefined : responseBody, {
		headers: responseHeaders ?? {},
		status,
	});
}) as typeof fetch;

export default curlFetcher;
