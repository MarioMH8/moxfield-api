import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	PackageCreateOptions,
	PackageListType,
	PackageSearchOptions,
	PackageSearchType,
	PackageSearchView,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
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
	 * Applies one package to a deck (`POST /v2/packages/{publicId}/apply-to/{deckPublicId}`).
	 * Both identifiers are encoded and required; Moxfield answers without a body.
	 * Needs `auth`.
	 */
	async apply(publicId: string, deckPublicId: string): Promise<void> {
		this.requireSession('apply');
		const packagePath = Input.path(publicId, 'publicId');
		const deckPath = Input.path(deckPublicId, 'deckPublicId');
		this.reader.validateInput('packagesApply', { deckPublicId, publicId });

		await this.reader.empty('packagesApply', `${API_BASE_URL}/v2/packages/${packagePath}/apply-to/${deckPath}`, {
			method: 'POST',
		});
	}

	/**
	 * Creates a package (`POST /v2/packages`) with the editor payload: name,
	 * description, board text, visibility and pricing provider. Optional fields
	 * left `undefined` are omitted. Needs `auth`.
	 */
	async create(options: PackageCreateOptions): Promise<void> {
		this.requireSession('create');
		const payload: Record<string, unknown> = {
			name: Input.required(options.name, 'name'),
			visibility: options.visibility,
		};
		if (options.description !== undefined) {
			payload['description'] = options.description;
		}
		if (options.mainboard !== undefined) {
			payload['mainboard'] = options.mainboard;
		}
		if (options.sideboard !== undefined) {
			payload['sideboard'] = options.sideboard;
		}
		if (options.pricingProvider !== undefined) {
			payload['pricingProvider'] = options.pricingProvider;
		}
		this.reader.validateInput('packagesCreate', { options });

		await this.reader.empty('packagesCreate', `${API_BASE_URL}/v2/packages`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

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
	 * Pins one package (`POST /packages/pins/{id}`). `packageId` is the internal
	 * `id` of the package (`search()` / `list()`), not its `publicId`; a blank id
	 * is rejected before sending. Needs `auth` and answers without a body.
	 */
	async pin(packageId: string): Promise<void> {
		this.requireSession('pin');
		const path = Input.path(packageId, 'packageId');
		this.reader.validateInput('packagesPin', { packageId });

		await this.reader.empty('packagesPin', `${API_BASE_URL}/packages/pins/${path}`, { method: 'POST' });
	}

	/**
	 * Rewrites the order of the pinned packages (`PUT /packages/pins/order`).
	 * The body carries `{ packageIds }` with internal package ids (`id`, not
	 * `publicId`); every entry must be a non-empty string. Needs `auth` and
	 * answers without a body.
	 */
	async reorderPins(packageIds: string[]): Promise<void> {
		this.requireSession('reorderPins');
		if (!Array.isArray(packageIds) || packageIds.some(id => typeof id !== 'string' || id.trim() === '')) {
			throw new TypeError('packageIds must be an array of non-empty strings');
		}
		this.reader.validateInput('packagesReorderPins', { packageIds });

		await this.reader.empty('packagesReorderPins', `${API_BASE_URL}/packages/pins/order`, {
			body: JSON.stringify({ packageIds: packageIds.map(id => id.trim()) }),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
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

	/**
	 * Removes the pin from one package (`DELETE /packages/pins/{id}`).
	 * `packageId` is the internal package `id`, not its `publicId`; needs `auth`
	 * and answers without a body.
	 */
	async unpin(packageId: string): Promise<void> {
		this.requireSession('unpin');
		const path = Input.path(packageId, 'packageId');
		this.reader.validateInput('packagesUnpin', { packageId });

		await this.reader.empty('packagesUnpin', `${API_BASE_URL}/packages/pins/${path}`, { method: 'DELETE' });
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`packages.${method}() needs a session`);
		}
	}
}

export default PackagesApi;
