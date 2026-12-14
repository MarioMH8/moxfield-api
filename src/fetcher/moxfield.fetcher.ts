import type { RequestAuthenticator } from '../auth/auth.type';
import { MoxfieldError, NotFoundMoxfieldError, RateLimitedMoxfieldError, UnauthenticatedMoxfieldError } from '../error';
import type { FetcherType } from './fetcher.type';
import createRetryFetcher from './retry.fetcher';
import userAgent from './user-agent';

const BODY_SNIPPET_LENGTH = 200;

type TextFetcherType = (input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]) => Promise<string>;

type EmptyFetcherType = (input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]) => Promise<void>;

type BodyReader<T> = (response: Response, body: string) => T;

type JsonReviver = (key: string, value: unknown) => unknown;

interface MoxfieldFetcherOptions {
	/**
	 *Session that provides the authentication headers and renews them on `401`.
	 */
	authenticator?: RequestAuthenticator | undefined;
	/**
	 *Runs inside `JSON.parse`; the default reader uses it to rebuild `Date` fields.
	 */
	reviver?: JsonReviver | undefined;
}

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
 * Builds a requester that adds the browser User-Agent, attaches the session
 * headers, retries 429 responses and maps every unsuccessful response to the
 * library's typed errors. `read` turns a successful body into the requested
 * value (JSON object or raw text).
 *
 * A `401` renews the session once and retries, when the authenticator can do it
 * and the renewal actually changed the bearer token; a caller that sets its own
 * `Authorization` header keeps full control and the library never touches the
 * session for that request.
 */
function createRequester(fetcher: FetcherType, authenticator?: RequestAuthenticator) {
	const retryFetcher = createRetryFetcher(fetcher);

	return async function request<T>(
		read: BodyReader<T>,
		input: Parameters<FetcherType>[0],
		init?: Parameters<FetcherType>[1]
	): Promise<T> {
		const callerHeaders = new Headers(init?.headers);
		const session = callerHeaders.has('Authorization') ? undefined : authenticator;

		const send = async (): Promise<{ authorization: string | undefined; response: Response }> => {
			const headers = new Headers(callerHeaders);
			if (!headers.has('User-Agent')) {
				headers.set('User-Agent', userAgent);
			}

			let authorization: string | undefined;
			if (session !== undefined) {
				const sessionHeaders = await session.headers();
				for (const [name, value] of Object.entries(sessionHeaders)) {
					headers.set(name, value);
				}
				authorization = sessionHeaders['authorization'];
			}

			return { authorization, response: await retryFetcher(input, { ...init, headers }) };
		};

		let attempt = await send();

		if (attempt.response.status === 401 && session?.canRefresh === true) {
			await session.refresh();
			const renewedHeaders = await session.headers();
			const renewed = renewedHeaders['authorization'];
			if (renewed === undefined || renewed === attempt.authorization) {
				const body = await attempt.response.text();
				throw new UnauthenticatedMoxfieldError(
					describeErrorResponse(attempt.response, body, parseErrorPayload(body))
				);
			}
			attempt = await send();
		}

		const response = attempt.response;
		if (response.ok) {
			return read(response, await response.text());
		}

		const body = await response.text();
		const payload = parseErrorPayload(body);

		if (response.status === 401) {
			throw new UnauthenticatedMoxfieldError(describeErrorResponse(response, body, payload));
		}
		if (response.status === 404) {
			throw new NotFoundMoxfieldError();
		}
		if (response.status === 429) {
			const retryAfterHeader = response.headers.get('Retry-After');
			const retryAfter = retryAfterHeader === null ? undefined : Number.parseInt(retryAfterHeader, 10);
			throw new RateLimitedMoxfieldError(retryAfter);
		}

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
function createMoxfieldFetcher(fetcher: FetcherType = fetch, options: MoxfieldFetcherOptions = {}): FetcherType {
	const request = createRequester(fetcher, options.authenticator);

	return (async (...arguments_: Parameters<FetcherType>): Promise<unknown> =>
		request((response, body) => readJson(response, body, options.reviver), ...arguments_)) as FetcherType;
}

/**
 * Fetcher for `text/plain` endpoints (deck exports): returns the body verbatim,
 * without attempting to parse it as JSON, while sharing the User-Agent, session
 * headers, retry, 401, 404 and 429 behaviour of the JSON fetcher.
 */
function createMoxfieldTextFetcher(
	fetcher: FetcherType = fetch,
	authenticator?: RequestAuthenticator
): TextFetcherType {
	const request = createRequester(fetcher, authenticator);

	return async (input, init) => request(readText, input, init);
}

/**
 * Fetcher for endpoints whose success carries no body (`204 No Content`, a
 * logout): the body is read but never returned or parsed, while the
 * User-Agent, session headers, retry and error mapping stay the same as
 * everywhere else.
 */
function createMoxfieldEmptyFetcher(
	fetcher: FetcherType = fetch,
	authenticator?: RequestAuthenticator
): EmptyFetcherType {
	const request = createRequester(fetcher, authenticator);

	return async (input, init) => {
		await request(readText, input, init);
	};
}

export default createMoxfieldFetcher;
export {
	createMoxfieldEmptyFetcher,
	createMoxfieldTextFetcher,
	type EmptyFetcherType,
	type JsonReviver,
	type TextFetcherType,
};
export { default as MOXFIELD_USER_AGENT } from './user-agent';
