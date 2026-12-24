import Timer from '../timer';
import type { FetcherType } from './fetcher.type';

interface ThrottleFetcherOptions {
	maxConcurrency?: number | undefined;
	minIntervalMs?: number | undefined;
	now?: (() => number) | undefined;
	wait?: ((ms: number) => Promise<void>) | undefined;
}

interface PendingRequest {
	callArguments: Parameters<FetcherType>;
	reject: (reason: unknown) => void;
	resolve: (value: Response) => void;
}

/**
 * Spaces request starts by `minIntervalMs` and caps in-flight requests with
 * `maxConcurrency`, so parallel callers do not turn into a burst that
 * Cloudflare can flag.
 */
class ThrottleFetcher {
	static create(fetcher: FetcherType, options: ThrottleFetcherOptions = {}): FetcherType {
		const minIntervalMs = options.minIntervalMs ?? 0;
		if (!Number.isFinite(minIntervalMs) || minIntervalMs < 0) {
			throw new RangeError('minIntervalMs must be a non-negative number');
		}
		const maxConcurrency = options.maxConcurrency ?? 1;
		if (!Number.isSafeInteger(maxConcurrency) || maxConcurrency < 1) {
			throw new TypeError('maxConcurrency must be a positive integer');
		}

		const queue: PendingRequest[] = [];
		const now = options.now ?? (() => Date.now());
		const wait = options.wait ?? ((ms: number) => Timer.wait(ms));
		let active = 0;
		let nextStart = 0;
		let isWaiting = false;

		async function run(pending: PendingRequest): Promise<void> {
			try {
				pending.resolve(await fetcher(...pending.callArguments));
			} catch (error) {
				pending.reject(error);
			} finally {
				active -= 1;
				drain();
			}
		}

		function scheduleDrain(delay: number): void {
			if (isWaiting) {
				return;
			}
			isWaiting = true;
			void wait(delay).then(() => {
				isWaiting = false;
				drain();
			});
		}

		function drain(): void {
			while (active < maxConcurrency && queue.length > 0) {
				const current = now();
				const delay = nextStart - current;
				if (delay > 0) {
					scheduleDrain(delay);

					return;
				}
				const pending = queue.shift();
				if (pending === undefined) {
					return;
				}
				active += 1;
				nextStart = current + minIntervalMs;
				void run(pending);
			}
		}

		return ((...callArguments: Parameters<FetcherType>) =>
			new Promise<Response>((resolve, reject) => {
				queue.push({ callArguments, reject, resolve });
				drain();
			})) as FetcherType;
	}
}

export default ThrottleFetcher;
export type { ThrottleFetcherOptions };
