import { describe, expect, it } from 'bun:test';

import type { FetcherType } from './fetcher.type';
import ThrottleFetcher from './throttle.fetcher';

describe('ThrottleFetcher', () => {
	it('spaces request starts by minIntervalMs', async () => {
		let current = 0;
		const timestamps: number[] = [];
		const delays: number[] = [];
		const fetcher = (() => {
			timestamps.push(current);

			return Promise.resolve(new Response('ok'));
		}) as unknown as FetcherType;
		const throttled = ThrottleFetcher.create(fetcher, {
			maxConcurrency: 1,
			minIntervalMs: 10,
			now: () => current,
			wait: ms => {
				delays.push(ms);
				current += ms;

				return Promise.resolve();
			},
		});

		await Promise.all([
			throttled('https://example.com/1'),
			throttled('https://example.com/2'),
			throttled('https://example.com/3'),
		]);

		expect(timestamps).toEqual([0, 10, 20]);
		expect(delays).toEqual([10, 10]);
	});

	it('caps concurrent requests at maxConcurrency', async () => {
		const gates = [
			Promise.withResolvers<Response>(),
			Promise.withResolvers<Response>(),
			Promise.withResolvers<Response>(),
		];
		let calls = 0;
		const fetcher = (() => {
			const gate = gates[calls];
			calls += 1;
			if (gate === undefined) {
				throw new Error('unexpected call');
			}

			return gate.promise;
		}) as unknown as FetcherType;
		const throttled = ThrottleFetcher.create(fetcher, { maxConcurrency: 2, minIntervalMs: 0 });

		const first = throttled('https://example.com/1');
		const second = throttled('https://example.com/2');
		const third = throttled('https://example.com/3');
		await Promise.resolve();
		expect(calls).toBe(2);

		gates[0]?.resolve(Response.json({ ok: 1 }));
		await first;
		await Promise.resolve();
		expect(calls).toBe(3);

		gates[1]?.resolve(Response.json({ ok: 2 }));
		gates[2]?.resolve(Response.json({ ok: 3 }));
		await Promise.all([second, third]);
	});

	it('propagates rejections and frees the slot', async () => {
		let calls = 0;
		const fetcher = (() => {
			calls += 1;

			return calls === 1 ? Promise.reject(new Error('boom')) : Promise.resolve(Response.json({ ok: true }));
		}) as unknown as FetcherType;
		const throttled = ThrottleFetcher.create(fetcher, { maxConcurrency: 1, minIntervalMs: 0 });

		let failure: unknown;
		try {
			await throttled('https://example.com/1');
		} catch (error) {
			failure = error;
		}
		expect(failure).toBeInstanceOf(Error);
		expect((failure as Error).message).toBe('boom');
		const response = await throttled('https://example.com/2');
		expect(response.status).toBe(200);
		expect(calls).toBe(2);
	});

	it('rejects invalid throttle values', () => {
		const fetcher = (() => Promise.resolve(new Response('ok'))) as unknown as FetcherType;

		expect(() => ThrottleFetcher.create(fetcher, { minIntervalMs: -1 })).toThrow(RangeError);
		expect(() => ThrottleFetcher.create(fetcher, { maxConcurrency: 0 })).toThrow(TypeError);
	});
});
