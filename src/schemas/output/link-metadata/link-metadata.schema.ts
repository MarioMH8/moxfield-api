import { z } from 'zod';

/** Link preview metadata returned by `POST /posts/meta-data`. */
const LinkMetadataTypeSchema = z.object({
	description: z.string().optional(),
	image: z.string().nullish(),
	siteName: z.string().nullish(),
	title: z.string().optional(),
	url: z.string().nullish(),
});

export default LinkMetadataTypeSchema;
