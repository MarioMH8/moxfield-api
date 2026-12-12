import { describe, expect, it } from 'bun:test';

import { cardPrices } from '../../../test/fixtures';
import PricesSchema from './prices.schema';

describe('PricesSchema', () => {
	it('parses a live prices payload without lastUpdatedAtUtc', () => {
		const result = PricesSchema.safeParse(cardPrices);

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.usd).toBe(2.49);
			expect(result.data.lastUpdatedAtUtc).toBeUndefined();
		}
	});

	it('still coerces lastUpdatedAtUtc when the API sends it', () => {
		const result = PricesSchema.safeParse({
			...cardPrices,
			lastUpdatedAtUtc: '2026-12-10T00:00:00.000Z',
		});

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.lastUpdatedAtUtc).toBeInstanceOf(Date);
		}
	});
});
