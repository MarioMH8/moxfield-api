import { z } from 'zod';

import { AccountFollowsSchema } from '../account-follows';
import { AccountListsSchema } from '../account-lists';
import { AccountRefreshSchema } from '../account-refresh';
import { AccountWishListSchema } from '../account-wish-list';

/**
 * Answer of `POST /v1/startup/authenticated`: the whole context of the
 * signed-in account in one payload. Each section has its own schema and type,
 * so a caller can take the part it needs (`AccountRefreshType`,
 * `AccountFollowsType`, `AccountWishListType`, `AccountListsType`).
 */
const AccountContextSchema = z.strictObject({
	allLists: AccountListsSchema,
	follows: AccountFollowsSchema,
	refresh: AccountRefreshSchema,
	wishList: AccountWishListSchema,
});

export default AccountContextSchema;
