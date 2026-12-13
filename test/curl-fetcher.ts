import { execFileSync } from 'node:child_process';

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
export const curlFetcher = ((input: Request | string | URL, init?: RequestInit) => {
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
	const headers = new Headers(init?.headers);

	for (const [name, value] of headers) {
		curlArguments.push('-H', `${name}: ${value}`);
	}

	curlArguments.push(url);

	const output = execFileSync(CURL, curlArguments, { maxBuffer: MAX_BUFFER }).toString('utf8');
	const metaStart = output.lastIndexOf(META_MARKER);
	const body = output.slice(0, metaStart);
	const [rawStatus = '', contentType = ''] = output.slice(metaStart + META_MARKER.length).split('\n', 2);
	const status = Number.parseInt(rawStatus, 10);
	const isBodyless = status === 204 || status === 205 || status === 304;
	const responseHeaders = contentType === '' ? undefined : { 'content-type': contentType };

	return Promise.resolve(
		new Response(isBodyless || body === '' ? undefined : body, { headers: responseHeaders ?? {}, status })
	);
}) as typeof fetch;

export default curlFetcher;
