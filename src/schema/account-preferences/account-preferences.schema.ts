import { z } from 'zod';

/**
 * Per-user flags the deck builder stores. Moxfield adds and removes keys here,
 * so the schema names the ones the web client reads and tolerates nothing
 * else: a new flag is a drift alarm, not a silent change.
 */
const AccountPreferencesSchema = z.strictObject({
	collectionStyle: z.string().optional(),
	hasConfirmedCardTraderModal: z.string().optional(),
	isFirstMoxleComplete: z.string().optional(),
});

export default AccountPreferencesSchema;
