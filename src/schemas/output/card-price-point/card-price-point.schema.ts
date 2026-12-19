import { z } from 'zod';

/**
 * One day of the card's price history. Moxfield omits the providers it has no
 * price for, so every value but `date` is optional; the short names are the
 * providers, the same ones `PricesSchema` uses.
 */
const CardPricePointSchema = z.strictObject({
	ck: z.number().nullish(),
	ck_buy: z.number().nullish(),
	ck_buy_etched: z.number().nullish(),
	ck_buy_foil: z.number().nullish(),
	ck_etched: z.number().nullish(),
	ck_foil: z.number().nullish(),
	csi: z.number().nullish(),
	csi_buy: z.number().nullish(),
	csi_buy_foil: z.number().nullish(),
	csi_foil: z.number().nullish(),
	ct: z.number().nullish(),
	ct_etched: z.number().nullish(),
	ct_foil: z.number().nullish(),
	date: z.coerce.date(),
	eur: z.number().nullish(),
	eur_foil: z.number().nullish(),
	mp: z.number().nullish(),
	mp_etched: z.number().nullish(),
	mp_foil: z.number().nullish(),
	scg: z.number().nullish(),
	scg_buy: z.number().nullish(),
	scg_etched: z.number().nullish(),
	scg_etched_buy: z.number().nullish(),
	scg_foil: z.number().nullish(),
	scg_foil_buy: z.number().nullish(),
	tix: z.number().nullish(),
	tix_fb: z.number().nullish(),
	usd: z.number().nullish(),
	usd_etched: z.number().nullish(),
	usd_foil: z.number().nullish(),
});

export default CardPricePointSchema;
