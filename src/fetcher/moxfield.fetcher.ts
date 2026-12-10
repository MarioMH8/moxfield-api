import { MoxfieldError, NotFoundMoxfieldError, RateLimitedMoxfieldError } from '../error';
import type { FetcherType } from './fetcher.type';
import createRetryFetcher from './retry.fetcher';

const MOXFIELD_USER_AGENT =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BODY_SNIPPET_LENGTH = 200;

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

export default function createMoxfieldFetcher(fetcher: FetcherType = fetch): FetcherType {
	const retryFetcher = createRetryFetcher(fetcher);

	return async function moxfieldFetcher(...arguments_: Parameters<FetcherType>): Promise<unknown> {
		const [input, init] = arguments_;
		const headers = new Headers(init?.headers);
		if (!headers.has('User-Agent')) {
			headers.set('User-Agent', MOXFIELD_USER_AGENT);
		}

		const response = await retryFetcher(input, { ...init, headers });

		if (response.ok) {
			const body = await response.text();
			try {
				return JSON.parse(body) as unknown;
			} catch {
				throw new MoxfieldError(response.status, describeErrorResponse(response, body, undefined));
			}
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
	} as FetcherType;
}

export { MOXFIELD_USER_AGENT };
