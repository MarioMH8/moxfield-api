import { describe, expect, it } from 'bun:test';

import type { FetcherType } from './fetcher.type';
import RetryFetcher from './retry.fetcher';

describe('createRetryFetcher', () => {
	const successResponse = new Response('ok', { status: 200 });
	const rateLimitedResponse = new Response('rate-limited', { status: 429 });

	function recordingWait(delays: number[]): (ms: number) => Promise<void> {
		return ms => {
			delays.push(ms);

			return Promise.resolve();
		};
	}

	it('passes through non-429 responses unchanged', async () => {
		const fetcher = (() => Promise.resolve(successResponse)) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 3, 1000, recordingWait([]));

		const result = await retryFetcher('https://example.com');

		expect(result).toBe(successResponse);
	});

	it('retries on 429 and eventually succeeds', async () => {
		let calls = 0;
		const delays: number[] = [];
		const fetcher = (() => {
			calls += 1;

			return Promise.resolve(calls < 3 ? rateLimitedResponse : successResponse);
		}) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 3, 10, recordingWait(delays));

		const result = await retryFetcher('https://example.com');

		expect(result).toBe(successResponse);
		expect(calls).toBe(3);
		expect(delays).toEqual([10, 10]);
	});

	it('gives up after maxRetries and returns the last 429 response without a trailing wait', async () => {
		let calls = 0;
		const delays: number[] = [];
		const fetcher = (() => {
			calls += 1;

			return Promise.resolve(rateLimitedResponse);
		}) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 3, 1, recordingWait(delays));

		const result = await retryFetcher('https://example.com');

		expect(result.status).toBe(429);
		expect(calls).toBe(3);
		expect(delays).toEqual([1, 1]);
	});

	it('backs off using the Retry-After header', async () => {
		const delays: number[] = [];
		const fetcher = (() =>
			Promise.resolve(
				new Response('rate-limited', {
					headers: { 'Retry-After': '2' },
					status: 429,
				})
			)) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 2, 1, recordingWait(delays));

		await retryFetcher('https://example.com');

		expect(delays).toEqual([2000]);
	});

	it('falls back to the configured backoff without a usable Retry-After header', async () => {
		const delays: number[] = [];
		const fetcher = (() =>
			Promise.resolve(new Response('rate-limited', { status: 429 }))) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 2, 25, recordingWait(delays));

		await retryFetcher('https://example.com');

		expect(delays).toEqual([25]);

		const malformedDelays: number[] = [];
		const malformedFetcher = (() =>
			Promise.resolve(
				new Response('rate-limited', { headers: { 'Retry-After': 'later' }, status: 429 })
			)) as unknown as FetcherType;
		const malformedRetry = RetryFetcher.create(malformedFetcher, 2, 25, recordingWait(malformedDelays));

		await malformedRetry('https://example.com');

		expect(malformedDelays).toEqual([25]);
	});

	it('throws when maxRetries is zero and no response is produced', async () => {
		const fetcher = (() => Promise.resolve(successResponse)) as unknown as FetcherType;
		const retryFetcher = RetryFetcher.create(fetcher, 0);
		let error: unknown;
		try {
			await retryFetcher('https://example.com');
		} catch (error_) {
			error = error_;
		}

		expect(error).toBeInstanceOf(TypeError);
	});
});
