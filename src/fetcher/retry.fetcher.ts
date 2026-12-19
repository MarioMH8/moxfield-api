import Timer from '../timer';
import type { FetcherType } from './fetcher.type';

type Sleeper = (ms: number) => Promise<void>;

class RetryFetcher {
	static create(
		fetcher: FetcherType,
		maxRetries = 3,
		backoffMs = 1000,
		wait: Sleeper = ms => Timer.wait(ms)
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
				const delay = Number.isNaN(parsed) ? backoffMs : Math.max(parsed * 1000, 0);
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
