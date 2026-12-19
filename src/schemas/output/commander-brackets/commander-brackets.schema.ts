import { z } from 'zod';

/**
 * Commander bracket data that arrives with the account context: the rules
 * version and, per card, the game-changer category it belongs to.
 */
const CommanderBracketsSchema = z.strictObject({
	gameChangerCategories: z.record(z.string(), z.string()),
	rulesVersion: z.number(),
});

export default CommanderBracketsSchema;
