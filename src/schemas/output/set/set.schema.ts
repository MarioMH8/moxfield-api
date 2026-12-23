import { z } from 'zod';

import { SetTypeSchema } from '../set-type';

/**
 * One Magic set as Moxfield lists it in `GET /sets`, `GET /sets/upcoming` and
 * the `set` field of `GET /sets/{code}`. `abbreviation` is the set code every
 * other helper accepts (`lea`, `mh1`).
 */
const SetSchema = z.strictObject({
	abbreviation: z.string(),
	cardCount: z.number(),
	id: z.string(),
	imageSequence: z.number(),
	isDigital: z.boolean(),
	isFoilOnly: z.boolean(),
	lastUpdatedAtUtc: z.coerce.date(),
	name: z.string(),
	releasedAt: z.coerce.date(),
	setType: SetTypeSchema,
});

export default SetSchema;
