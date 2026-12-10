import { z } from 'zod';
import { createZodFetcher } from 'zod-fetch';

import createMoxfieldFetcher from '../../fetcher';
import type { UserProfileType, UserSearchType, UserTopType } from '../../schema';
import { UserProfileSchema, UserSearchSchema, UserTopSchema } from '../../schema';
import API_BASE_URL from '../base-url';

const usernameSchema = z.string().trim().min(1, { message: 'username must not be empty' });

const userSearchFilterSchema = z.string().trim().min(3, { message: 'filter must be at least 3 characters long' });

const userSearchOptionsSchema = z.object({
	pageNumber: z.number().int().positive().optional(),
	pageSize: z.number().int().min(1).max(100).optional(),
});

type UserSearchOptions = z.input<typeof userSearchOptionsSchema>;

const fetchWithZod = createZodFetcher(createMoxfieldFetcher());

class UsersApi {
	/**
	 * Fetches a public user profile by its Moxfield user name.
	 *
	 * @param username Exact user name, for example `Au57inC`.
	 * @throws {MoxfieldError} `404` for an unknown user.
	 */
	async findById(username: string): Promise<UserProfileType> {
		const parsed = usernameSchema.parse(username);

		return fetchWithZod(UserProfileSchema, `${API_BASE_URL}/v1/users/${encodeURIComponent(parsed)}`, {
			method: 'GET',
		});
	}

	/**
	 * Single-page wrapper around the Moxfield user search endpoint.
	 * Returns the API response as-is, including its pagination metadata.
	 *
	 * Moxfield rejects filters shorter than three characters, so the filter is
	 * validated here and a `ZodError` is thrown before any request is made.
	 *
	 * @param filter Free-text user name filter (at least 3 characters).
	 * @param options Pagination options.
	 */
	async search(filter: string, options: UserSearchOptions = {}): Promise<UserSearchType> {
		const parsedFilter = userSearchFilterSchema.parse(filter);
		const { pageNumber, pageSize } = userSearchOptionsSchema.parse(options);

		const parameters = new URLSearchParams({ filter: parsedFilter });
		if (pageNumber !== undefined) {
			parameters.set('pageNumber', String(pageNumber));
		}
		if (pageSize !== undefined) {
			parameters.set('pageSize', String(pageSize));
		}

		return fetchWithZod(UserSearchSchema, `${API_BASE_URL}/v2/users/search-sfw?${parameters}`, {
			method: 'GET',
		});
	}

	/**
	 * Fetches the public top-users payload: newest, most viewed and most
	 * followed users, plus the spotlight user (a full profile).
	 */
	async top(): Promise<UserTopType> {
		return fetchWithZod(UserTopSchema, `${API_BASE_URL}/v2/users/top`, { method: 'GET' });
	}
}

export default UsersApi;
export type { UserSearchOptions };
