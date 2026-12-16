import { z } from 'zod';

/**
 * One day of the card's price history. Moxfield omits the providers it has no
 * price for, so every value but `date` is optional; the short names are the
 * providers, the same ones `PricesSchema` uses.
 */
const CardPricePointSchema = z.strictObject({
	ck: z.number().nullish(),
	ck_buy: z.number().nullish(),
	csi: z.number().nullish(),
	ct: z.number().nullish(),
	date: z.coerce.date(),
	eur: z.number().nullish(),
	mp: z.number().nullish(),
	scg: z.number().nullish(),
	scg_buy: z.number().nullish(),
	tix: z.number().nullish(),
	usd: z.number().nullish(),
});

export default CardPricePointSchema;
