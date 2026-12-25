import { z } from 'zod';

/**
 * Query options of `DELETE /v1/trade-binders/{id}`: `deleteCards` also
 * removes the cards stored in the binder when true.
 */
const TradeBinderDeleteOptionsSchema = z.strictObject({
	deleteCards: z.boolean().optional().describe('Also delete the cards stored in the binder when true.'),
});

export default TradeBinderDeleteOptionsSchema;
