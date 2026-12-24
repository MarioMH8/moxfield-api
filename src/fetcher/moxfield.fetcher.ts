import type { RequestAuthenticator } from '../auth/auth.type';
import {
	CloudflareBlockedError,
	MoxfieldError,
	NotFoundMoxfieldError,
	RateLimitedMoxfieldError,
	UnauthenticatedMoxfieldError,
} from '../error';
import { browserHeaders, mergeHeaderRecords } from './browser-headers';
import { cloudflareBlockedMessage, isCloudflareBlock } from './cloudflare';
import type { FetcherType, TextResponseOptions } from './fetcher.type';
import type { JsonReviver, MoxfieldFetcherOptions } from './moxfield-fetcher.options';
import RetryFetcher from './retry.fetcher';

const BODY_SNIPPET_LENGTH = 200;

type TextFetcherType = (
	input: Parameters<FetcherType>[0],
	init?: Parameters<FetcherType>[1],
	options?: TextResponseOptions
) => Promise<string>;

type EmptyFetcherType = (input: Parameters<FetcherType>[0], init?: Parameters<FetcherType>[1]) => Promise<void>;

type BodyReader<T> = (response: Response, body: string) => T;

/**
 * Fetcher pipeline for JSON, text and empty endpoints. Every request gets the
 * browser User-Agent, the session headers, the 429 retry and the typed error
 * mapping; the endpoint shape only changes how a successful body is read.
 */
class MoxfieldFetcher {
	/**
	 * Fetcher for endpoints whose success carries no body (`204 No Content`, a
	 * logout): the body is read but never returned or parsed.
	 */
	static empty(
		fetcher: FetcherType = fetch,
		authenticator?: RequestAuthenticator,
		headers?: Record<string, string>
	): EmptyFetcherType {
		const request = this.createRequester(fetcher, authenticator, headers);

		return async (input, init) => {
			await request((response, body) => this.readText(response, body), input, init);
		};
	}

	/**
	 * Fetcher for JSON endpoints: parses the body and rejects non-JSON responses
	 * (for example a Cloudflare HTML challenge) with a `MoxfieldError`. `reviver`
	 * runs inside `JSON.parse`, which is how the entrypoint without zod rebuilds
	 * the date fields without walking the parsed object afterwards.
	 */
	static json(fetcher: FetcherType = fetch, options: MoxfieldFetcherOptions = {}): FetcherType {
		const request = this.createRequester(fetcher, options.authenticator, options.headers);

		return (async (...arguments_: Parameters<FetcherType>): Promise<unknown> =>
			request((response, body) => this.readJson(response, body, options.reviver), ...arguments_)) as FetcherType;
	}

	/**
	 * Fetcher for `text/plain` endpoints (deck exports): returns the body
	 * verbatim without attempting to parse it as JSON.
	 */
	static text(
		fetcher: FetcherType = fetch,
		authenticator?: RequestAuthenticator,
		headers?: Record<string, string>
	): TextFetcherType {
		const request = this.createRequester(fetcher, authenticator, headers);

		return async (input, init, options) => {
			if (options?.host !== undefined) {
				const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
				const { hostname } = new URL(requestUrl);
				if (hostname !== options.host) {
					throw new MoxfieldError(undefined, `Expected host ${options.host} but requested ${hostname}`);
				}
			}

			return request((response, body) => this.readText(response, body, options), input, init);
		};
	}

	private static bodySnippet(body: string): string {
		const collapsed = body.replaceAll(/\s+/g, ' ').trim();

		return collapsed.length > BODY_SNIPPET_LENGTH ? `${collapsed.slice(0, BODY_SNIPPET_LENGTH)}…` : collapsed;
	}

	/**
	 * Builds a requester that adds the browser User-Agent, attaches the session
	 * headers, retries 429 responses and maps every unsuccessful response to the
	 * library's typed errors. `read` turns a successful body into the requested
	 * value (JSON object or raw text).
	 *
	 * A `401` renews the session once and retries, when the authenticator can do
	 * it and the renewal actually changed the bearer token; a caller that sets
	 * its own `Authorization` header keeps full control and the library never
	 * touches the session for that request.
	 */
	private static createRequester(
		fetcher: FetcherType,
		authenticator?: RequestAuthenticator,
		headers?: Record<string, string>
	) {
		const retryFetcher = RetryFetcher.create(fetcher);
		const defaultHeaders = mergeHeaderRecords(browserHeaders(), headers);

		return async <T>(
			read: BodyReader<T>,
			input: Parameters<FetcherType>[0],
			init?: Parameters<FetcherType>[1]
		): Promise<T> => {
			const callerHeaders = new Headers(init?.headers);
			const session = callerHeaders.has('Authorization') ? undefined : authenticator;

			const send = async (): Promise<{ authorization: string | undefined; response: Response }> => {
				const headers = new Headers(callerHeaders);
				for (const [name, value] of Object.entries(defaultHeaders)) {
					if (!headers.has(name)) {
						headers.set(name, value);
					}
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
						this.describeErrorResponse(attempt.response, body, this.parseErrorPayload(body))
					);
				}
				attempt = await send();
			}

			const response = attempt.response;
			if (response.ok) {
				return read(response, await response.text());
			}

			const body = await response.text();
			const payload = this.parseErrorPayload(body);

			if (response.status === 401) {
				throw new UnauthenticatedMoxfieldError(this.describeErrorResponse(response, body, payload));
			}
			if (response.status === 404) {
				throw new NotFoundMoxfieldError();
			}
			if (response.status === 429) {
				const retryAfterHeader = response.headers.get('Retry-After');
				const retryAfter = retryAfterHeader === null ? undefined : Number.parseInt(retryAfterHeader, 10);
				throw new RateLimitedMoxfieldError(retryAfter);
			}
			const contentType = response.headers.get('content-type');
			if (isCloudflareBlock(response.status, contentType, body)) {
				throw new CloudflareBlockedError(
					cloudflareBlockedMessage(contentType, body),
					response.headers.get('cf-ray') ?? undefined
				);
			}

			const status = typeof payload?.['status'] === 'number' ? payload['status'] : response.status;

			throw new MoxfieldError(status, this.describeErrorResponse(response, body, payload));
		};
	}

	private static describeErrorResponse(
		response: Response,
		body: string,
		payload: Record<string, unknown> | undefined
	): string {
		const status = [String(response.status), response.statusText].filter(part => part !== '').join(' ');
		const contentType = response.headers.get('content-type') ?? 'unknown';
		const detail = typeof payload?.['error'] === 'string' ? payload['error'] : this.bodySnippet(body);

		return `Moxfield request failed with ${status} (content-type: ${contentType})${detail === '' ? '' : `: ${detail}`}`;
	}

	private static parseErrorPayload(body: string): Record<string, unknown> | undefined {
		try {
			const parsed: unknown = JSON.parse(body);

			return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : undefined;
		} catch {
			return undefined;
		}
	}

	private static readJson(response: Response, body: string, reviver?: JsonReviver): unknown {
		try {
			return JSON.parse(body, reviver) as unknown;
		} catch {
			throw new MoxfieldError(response.status, this.describeErrorResponse(response, body, undefined));
		}
	}

	private static readText(response: Response, body: string, options?: TextResponseOptions): string {
		if (options?.contentTypes !== undefined) {
			const header = response.headers.get('content-type');
			const contentType = header?.split(';', 1)[0]?.trim().toLowerCase() ?? '';
			if (!options.contentTypes.includes(contentType)) {
				throw new MoxfieldError(
					response.status,
					`Moxfield returned unexpected content-type: ${header ?? 'none'}`
				);
			}
		}

		return body;
	}
}

export default MoxfieldFetcher;
export type { EmptyFetcherType, TextFetcherType };
export { default as MOXFIELD_USER_AGENT } from './user-agent';
