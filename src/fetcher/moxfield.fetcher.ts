import { MoxfieldError, NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../error';
import type { FetcherType } from './fetcher.type';
import createRetryFetcher from './retry.fetcher';

const MOXFIELD_USER_AGENT =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BODY_SNIPPET_LENGTH = 200;

type TextFetcherType = (input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]) => Promise<string>;

type BodyReader<T> = (response: Response, body: string) => T;

type JsonReviver = (key: string, value: unknown) => unknown;

function bodySnippet(body: string): string {
	const collapsed = body.replaceAll(/\s+/g, ' ').trim();

	return collapsed.length > BODY_SNIPPET_LENGTH ? `${collapsed.slice(0, BODY_SNIPPET_LENGTH)}…` : collapsed;
}

function parseErrorPayload(body: string): Record<string, unknown> | undefined {
	try {
		const parsed: unknown = JSON.parse(body);

		return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : undefined;
	} catch {
		return undefined;
	}
}

function describeErrorResponse(response: Response, body: string, payload: Record<string, unknown> | undefined): string {
	const status = [String(response.status), response.statusText].filter(part => part !== '').join(' ');
	const contentType = response.headers.get('content-type') ?? 'unknown';
	const detail = typeof payload?.['error'] === 'string' ? payload['error'] : bodySnippet(body);

	return `Moxfield request failed with ${status} (content-type: ${contentType})${detail === '' ? '' : `: ${detail}`}`;
}

function readJson(response: Response, body: string, reviver?: JsonReviver): unknown {
	try {
		return JSON.parse(body, reviver) as unknown;
	} catch {
		throw new MoxfieldError(response.status, describeErrorResponse(response, body, undefined));
	}
}

function readText(_response: Response, body: string): string {
	return body;
}

/**
 * Builds a requester that adds the browser User-Agent, retries 429 responses and
 * maps every unsuccessful response to the library's typed errors. `read` turns a
 * successful body into the requested value (JSON object or raw text).
 */
function createRequester(fetcher: FetcherType) {
	const retryFetcher = createRetryFetcher(fetcher);

	return async function request<T>(
		read: BodyReader<T>,
		input: Parameters<FetcherType>[0],
		init?: Parameters<FetcherType>[1]
	): Promise<T> {
		const headers = new Headers(init?.headers);
		if (!headers.has('User-Agent')) {
			headers.set('User-Agent', MOXFIELD_USER_AGENT);
		}

		const response = await retryFetcher(input, { ...init, headers });

		if (response.ok) {
			return read(response, await response.text());
		}
		if (response.status === 404) {
			throw new NotFoundMoxfieldError();
		}
		if (response.status === 429) {
			const retryAfterHeader = response.headers.get('Retry-After');
			const retryAfter = retryAfterHeader === null ? undefined : Number.parseInt(retryAfterHeader, 10);
			throw new RateLimitedMoxfieldError(retryAfter);
		}

		const body = await response.text();
		const payload = parseErrorPayload(body);
		const status = typeof payload?.['status'] === 'number' ? payload['status'] : response.status;

		throw new MoxfieldError(status, describeErrorResponse(response, body, payload));
	};
}

/**
 * Fetcher for JSON endpoints: parses the body and rejects non-JSON responses
 * (for example a Cloudflare HTML challenge) with a `MoxfieldError`. `reviver`
 * runs inside `JSON.parse`, which is how the entrypoint without zod rebuilds
 * the date fields without walking the parsed object afterwards.
 */
function createMoxfieldFetcher(fetcher: FetcherType = fetch, reviver?: JsonReviver): FetcherType {
	const request = createRequester(fetcher);

	return (async (...arguments_: Parameters<FetcherType>): Promise<unknown> =>
		request((response, body) => readJson(response, body, reviver), ...arguments_)) as FetcherType;
}

/**
 * Fetcher for `text/plain` endpoints (deck exports): returns the body verbatim,
 * without attempting to parse it as JSON, while sharing the User-Agent, retry,
 * 404 and 429 behaviour of the JSON fetcher.
 */
function createMoxfieldTextFetcher(fetcher: FetcherType = fetch): TextFetcherType {
	const request = createRequester(fetcher);

	return async (input, init) => request(readText, input, init);
}

export default createMoxfieldFetcher;
export { createMoxfieldTextFetcher, type JsonReviver, MOXFIELD_USER_AGENT, type TextFetcherType };
