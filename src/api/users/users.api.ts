import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	PaginationOptions,
	UserBlockedEntryType,
	UserDashboardOptions,
	UserDashboardType,
	UserFollowsMapType,
	UserMutedEntryType,
	UserProfileType,
	UserRelationPageType,
	UserSearchOptions,
	UserSearchType,
	UserSummaryType,
	UserTopType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

class UsersApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Blocks one user (`POST /v1/users/{userName}/block`); requires `auth`.
	 */
	async block(username: string): Promise<void> {
		this.requireSession('block');
		const path = Input.path(username, 'username');
		this.reader.validateInput('usersBlock', { username });
		await this.reader.empty('usersBlock', `${API_BASE_URL}/v1/users/${path}/block`, { method: 'POST' });
	}

	/**
	 * Lists the users blocked by the signed-in account (`GET /v1/users/blocked`).
	 *
	 * Requires `auth`.
	 */
	async blocked(): Promise<UserBlockedEntryType[]> {
		this.requireSession('blocked');
		this.reader.validateInput('usersBlocked', {});

		return this.reader.json('usersBlocked', `${API_BASE_URL}/v1/users/blocked`, { method: 'GET' });
	}

	/**
	 * Reads the dashboard feed of the signed-in account (`GET /v2/dashboards/user`).
	 */
	async dashboard(options: UserDashboardOptions = {}): Promise<UserDashboardType> {
		const parameters = new URLSearchParams();
		if (options.allPageSize !== undefined) {
			parameters.set('allPageSize', String(Pagination.pageSize(options.allPageSize)));
		}
		if (options.followingPageSize !== undefined) {
			parameters.set('followingPageSize', String(Pagination.pageSize(options.followingPageSize)));
		}
		this.reader.validateInput('usersDashboard', { options });

		return this.reader.json(
			'usersDashboard',
			Query.withParameters(`${API_BASE_URL}/v2/dashboards/user`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Fetches a public user profile by its Moxfield user name.
	 *
	 * @param username Exact user name, for example `Au57inC`.
	 * @throws {TypeError} When the user name is empty.
	 * @throws {MoxfieldError} `404` for an unknown user.
	 */
	async findById(username: string): Promise<UserProfileType> {
		const parsed = Input.required(username, 'username');
		this.reader.validateInput('usersFindById', { username });

		return this.reader.json('usersFindById', `${API_BASE_URL}/v1/users/${encodeURIComponent(parsed)}`, {
			method: 'GET',
		});
	}

	/**
	 * Follows one user (`POST /v1/users/follow/{userName}`); requires `auth`.
	 */
	async follow(username: string): Promise<UserSummaryType> {
		this.requireSession('follow');
		const path = Input.path(username, 'username');
		this.reader.validateInput('usersFollow', { username });

		return this.reader.json('usersFollow', `${API_BASE_URL}/v1/users/follow/${path}`, { method: 'POST' });
	}

	/**
	 * Lists one page of a user's followers (`GET /v1/users/{userName}/followers`).
	 */
	async followers(username: string, options: PaginationOptions = {}): Promise<UserRelationPageType> {
		const path = Input.path(username, 'username');
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		this.reader.validateInput('usersFollowers', { options, username });

		return this.reader.json(
			'usersFollowers',
			Query.withParameters(`${API_BASE_URL}/v1/users/${path}/followers`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Lists one page of the users a user follows (`GET /v1/users/{userName}/following`).
	 */
	async following(username: string, options: PaginationOptions = {}): Promise<UserRelationPageType> {
		const path = Input.path(username, 'username');
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		this.reader.validateInput('usersFollowing', { options, username });

		return this.reader.json(
			'usersFollowing',
			Query.withParameters(`${API_BASE_URL}/v1/users/${path}/following`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Reads the signed-in account's follow map (`GET /v1/users/follows`).
	 *
	 * Requires `auth`.
	 */
	async follows(): Promise<UserFollowsMapType> {
		this.requireSession('follows');
		this.reader.validateInput('usersFollows', {});

		return this.reader.json('usersFollows', `${API_BASE_URL}/v1/users/follows`, { method: 'GET' });
	}

	/**
	 * Mutes one user (`POST /v1/users/{userName}/mute`); requires `auth`.
	 */
	async mute(username: string): Promise<void> {
		this.requireSession('mute');
		const path = Input.path(username, 'username');
		this.reader.validateInput('usersMute', { username });
		await this.reader.empty('usersMute', `${API_BASE_URL}/v1/users/${path}/mute`, { method: 'POST' });
	}

	/**
	 * Lists the users muted by the signed-in account (`GET /v1/users/muted`).
	 *
	 * Requires `auth`.
	 */
	async muted(): Promise<UserMutedEntryType[]> {
		this.requireSession('muted');
		this.reader.validateInput('usersMuted', {});

		return this.reader.json('usersMuted', `${API_BASE_URL}/v1/users/muted`, { method: 'GET' });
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

		const parameters = new URLSearchParams({ filter: parsedFilter });
		Pagination.append(parameters, options);
		this.reader.validateInput('usersSearch', { filter, options });

		return this.reader.json('usersSearch', `${API_BASE_URL}/v2/users/search-sfw?${parameters.toString()}`, {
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

	/**
	 * Removes one block by its entry id (`DELETE /v1/users/blocked/{id}`); requires `auth`.
	 */
	async unblock(id: string): Promise<void> {
		this.requireSession('unblock');
		const path = Input.path(id, 'id');
		this.reader.validateInput('usersUnblock', { id });
		await this.reader.empty('usersUnblock', `${API_BASE_URL}/v1/users/blocked/${path}`, { method: 'DELETE' });
	}

	/**
	 * Unfollows one user (`POST /v1/users/unfollow/{userName}`); requires `auth`.
	 */
	async unfollow(username: string): Promise<void> {
		this.requireSession('unfollow');
		const path = Input.path(username, 'username');
		this.reader.validateInput('usersUnfollow', { username });
		await this.reader.empty('usersUnfollow', `${API_BASE_URL}/v1/users/unfollow/${path}`, { method: 'POST' });
	}

	/**
	 * Removes one mute (`DELETE /v1/users/muted/{userName}`); requires `auth`.
	 */
	async unmute(username: string): Promise<void> {
		this.requireSession('unmute');
		const path = Input.path(username, 'username');
		this.reader.validateInput('usersUnmute', { username });
		await this.reader.empty('usersUnmute', `${API_BASE_URL}/v1/users/muted/${path}`, { method: 'DELETE' });
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`users.${method}() needs a session`);
		}
	}
}

export default UsersApi;
