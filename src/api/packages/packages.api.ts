import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { PackageListType, PackageSearchOptions, PackageSearchType, PackageSearchView } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';
import Query from '../query';

const VIEW_PATHS: Record<PackageSearchView, string> = {
	all: '/v1/packages/search',
	bookmarked: '/v1/packages/bookmarked/search',
	followed: '/v1/packages/followed/search',
	liked: '/v1/packages/liked/search',
	personal: '/v1/packages/personal/search',
	sfw: '/v1/packages/search-sfw',
};

const SORT_MAP = {
	mostLiked: { sortDirection: 'descending', sortType: 'likes' },
	mostViewed: { sortDirection: 'descending', sortType: 'views' },
	recent: { sortDirection: 'descending', sortType: 'updated' },
} as const;

class PackagesApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Lists the signed-in account package dashboard (`GET /v1/packages`): owned
	 * and liked packages plus the pinned package ids. Needs `auth`.
	 */
	async list(): Promise<PackageListType> {
		this.requireSession('list');
		this.reader.validateInput('packagesList', {});

		return this.reader.json('packagesList', `${API_BASE_URL}/v1/packages`, { method: 'GET' });
	}

	/**
	 * Searches packages in one of the Moxfield views:
	 *
	 * - `sfw` (default): public safe-for-work search (`/search-sfw`).
	 * - `all`: unfiltered public search (`/search`).
	 * - `liked`, `followed`, `bookmarked`, `personal`: account views that need
	 *   `auth`.
	 *
	 * `q` is an alias for `deckName` (Moxfield filters packages by name there).
	 */
	async search(view: PackageSearchView = 'sfw', options: PackageSearchOptions = {}): Promise<PackageSearchType> {
		const path = (VIEW_PATHS as Record<string, string | undefined>)[view];
		if (path === undefined) {
			throw new TypeError(`Unknown package search view: ${view}`);
		}
		if (view !== 'all' && view !== 'sfw') {
			this.requireSession('search');
		}

		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		const deckName = options.deckName ?? options.q;
		Query.optional(parameters, 'deckName', deckName);
		Query.optional(parameters, 'filter', options.filter);
		const sort = options.sort === undefined ? undefined : SORT_MAP[options.sort];
		Query.optional(parameters, 'sortDirection', options.sortDirection ?? sort?.sortDirection);
		Query.optional(parameters, 'sortType', options.sortType ?? sort?.sortType);
		this.reader.validateInput('packagesSearch', { options, view });

		return this.reader.json('packagesSearch', Query.withParameters(`${API_BASE_URL}${path}`, parameters), {
			method: 'GET',
		});
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`packages.${method}() needs a session`);
		}
	}
}

export default PackagesApi;
