import { z } from 'zod';

import { testRelaxed } from '../../helpers';

const StrictSchema = z.union([z.literal('nonFoil'), z.literal('foil'), z.literal('etched'), z.literal('glossy')]);

const FinishSchema = testRelaxed(StrictSchema, z.string());

export default FinishSchema;
export { StrictSchema };
