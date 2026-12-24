import Timer from '../timer';
import type { FetcherType } from './fetcher.type';

type Sleeper = (ms: number) => Promise<void>;

/**
 * Retries `429` responses with `Retry-After` support and exponential backoff
 * with jitter. Any other status, including Cloudflare `403`, passes through
 * untouched so a blocked IP is not hammered.
 */
class RetryFetcher {
	static create(
		fetcher: FetcherType,
		maxRetries = 3,
		backoffMs = 1000,
		wait: Sleeper = ms => Timer.wait(ms),
		random: () => number = Math.random
	): FetcherType {
		return (async (...arguments_: Parameters<FetcherType>): Promise<Response> => {
			let response: Response | undefined;

			for (let attempt = 0; attempt < maxRetries; attempt += 1) {
				// eslint-disable-next-line no-await-in-loop
				response = await fetcher(...arguments_);
				if (response.ok || response.status !== 429) {
					return response;
				}
				if (attempt === maxRetries - 1) {
					break;
				}

				const retryAfterHeader = response.headers.get('Retry-After');
				const parsed = retryAfterHeader === null ? NaN : Number.parseInt(retryAfterHeader, 10);
				let delay: number;
				if (Number.isNaN(parsed)) {
					const exponential = backoffMs * 2 ** attempt;
					const jitter = Math.floor(random() * Math.max(1, exponential / 2));
					delay = exponential + jitter;
				} else {
					delay = Math.max(parsed * 1000, 0);
				}
				// eslint-disable-next-line no-await-in-loop
				await wait(delay);
			}

			if (response === undefined) {
				throw new TypeError('fetcher did not produce a response');
			}

			return response;
		}) as FetcherType;
	}
}

export default RetryFetcher;
