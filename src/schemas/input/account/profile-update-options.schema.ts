import { z } from 'zod';

const ProfileUpdateOptionsSchema = z.strictObject({
	displayName: z.string().optional(),
	location: z.string().optional(),
	preferredPronouns: z.string().optional(),
	profile: z.string().optional(),
});

export default ProfileUpdateOptionsSchema;
