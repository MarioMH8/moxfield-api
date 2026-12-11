import { z } from 'zod';

import { testRelaxed } from '../../helpers';

const StrictSchema = z.union([z.literal('unlisted'), z.literal('private'), z.literal('public'), z.literal('deleted')]);

const VisibilitySchema = testRelaxed(StrictSchema, z.string());

export default VisibilitySchema;
export { StrictSchema };
