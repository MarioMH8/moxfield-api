import { z } from 'zod';

import { testRelaxed } from '../../helpers';

const StrictSchema = z.union([z.literal('W'), z.literal('U'), z.literal('B'), z.literal('R'), z.literal('G')]);

const ColorIdentitySchema = testRelaxed(StrictSchema, z.string());

export default ColorIdentitySchema;
export { StrictSchema };
