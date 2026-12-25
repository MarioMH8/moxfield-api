import { z } from 'zod';

import { pageSize } from '../internal';

const UserDashboardOptionsSchema = z.strictObject({
	allPageSize: pageSize.optional().describe('Page size of the all-decks feed.'),
	followingPageSize: pageSize.optional().describe('Page size of the following-decks feed.'),
});

export default UserDashboardOptionsSchema;
