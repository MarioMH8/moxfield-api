import type { ResponseReader } from '../../reader/response-reader.type';
import type { UserProfileType, UserSearchType, UserTopType } from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

interface UserSearchOptions {
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
}

class UsersApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Fetches a public user profile by its Moxfield user name.
	 *
	 * @param username Exact user name, for example `Au57inC`.
	 * @throws {TypeError} When the user name is empty.
	 * @throws {MoxfieldError} `404` for an unknown user.
	 */
	async findById(username: string): Promise<UserProfileType> {
		const parsed = username.trim();
		if (parsed === '') {
			throw new TypeError('username must not be empty');
		}

		return this.reader.json('usersFindById', `${API_BASE_URL}/v1/users/${encodeURIComponent(parsed)}`, {
			method: 'GET',
		});
	}

	/**
	 * Single-page wrapper around the Moxfield user search endpoint.
	 * Returns the API response as-is, including its pagination metadata.
	 *
	 * Moxfield rejects filters shorter than three characters, so the filter is
	 * checked here and a `TypeError` is thrown before any request is made.
	 *
	 * @param filter Free-text user name filter (at least 3 characters).
	 * @param options Pagination options.
	 */
	async search(filter: string, options: UserSearchOptions = {}): Promise<UserSearchType> {
		const parsedFilter = filter.trim();
		if (parsedFilter.length < 3) {
			throw new TypeError('filter must be at least 3 characters long');
		}

		const { pageNumber, pageSize } = options;
		const parameters = new URLSearchParams({ filter: parsedFilter });
		if (pageNumber !== undefined) {
			parameters.set('pageNumber', String(Pagination.pageNumber(pageNumber)));
		}
		if (pageSize !== undefined) {
			parameters.set('pageSize', String(Pagination.pageSize(pageSize)));
		}

		return this.reader.json('usersSearch', `${API_BASE_URL}/v2/users/search-sfw?${parameters}`, {
			method: 'GET',
		});
	}

	/**
	 * Fetches the public top-users payload: newest, most viewed and most
	 * followed users, plus the spotlight user (a full profile).
	 */
	async top(): Promise<UserTopType> {
		return this.reader.json('usersTop', `${API_BASE_URL}/v2/users/top`, { method: 'GET' });
	}
}

export type { UserSearchOptions };
export default UsersApi;
