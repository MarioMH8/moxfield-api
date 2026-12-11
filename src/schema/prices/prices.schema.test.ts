import { describe, expect, it } from 'bun:test';

import PricesSchema from './prices.schema';

const pricesWithoutLastUpdatedAtUtc = {
	ck: undefined,
	ck_buy: undefined,
	ck_buy_etched: undefined,
	ck_buy_etched_qty: undefined,
	ck_buy_foil: undefined,
	ck_buy_foil_qty: undefined,
	ck_buy_qty: undefined,
	ck_etched: undefined,
	ck_foil: undefined,
	csi: 0.31,
	csi_buy: undefined,
	csi_buy_foil: undefined,
	csi_buy_foil_qty: undefined,
	csi_buy_qty: undefined,
	csi_foil: undefined,
	ct: undefined,
	ct_etched: undefined,
	ct_foil: undefined,
	eur: 1.75,
	eur_foil: undefined,
	mp: undefined,
	mp_etched: undefined,
	mp_foil: undefined,
	mp_qty: undefined,
	scg: undefined,
	scg_buy: undefined,
	scg_etched: undefined,
	scg_etched_buy: undefined,
	scg_etched_qty: undefined,
	scg_foil: undefined,
	scg_foil_buy: undefined,
	scg_foil_qty: undefined,
	scg_qty: undefined,
	tix: 0.02,
	tix_fb: undefined,
	usd: 2.49,
	usd_etched: undefined,
	usd_foil: 4.99,
};

describe('PricesSchema', () => {
	it('parses a live prices payload without lastUpdatedAtUtc', () => {
		const result = PricesSchema.safeParse(pricesWithoutLastUpdatedAtUtc);

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.usd).toBe(2.49);
			expect(result.data.lastUpdatedAtUtc).toBeUndefined();
		}
	});

	it('still coerces lastUpdatedAtUtc when the API sends it', () => {
		const result = PricesSchema.safeParse({
			...pricesWithoutLastUpdatedAtUtc,
			lastUpdatedAtUtc: '2026-12-10T00:00:00.000Z',
		});

		expect(result.success).toBe(true);

		if (result.success) {
			expect(result.data.lastUpdatedAtUtc).toBeInstanceOf(Date);
		}
	});
});
