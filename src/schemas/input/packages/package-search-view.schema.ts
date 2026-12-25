import { z } from 'zod';

const PackageSearchViewSchema = z.enum(['all', 'sfw', 'liked', 'followed', 'bookmarked', 'personal']);

export default PackageSearchViewSchema;
