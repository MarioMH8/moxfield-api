import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	CuratedDeckDecksPageType,
	CuratedDeckDetailType,
	CuratedDeckListOptions,
	CuratedDeckListPageType,
	CuratedDeckViewerType,
	PaginationOptions,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

class CuratedDecksApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Lists one page of curated lists by a user (`GET /v1/curated-decks/by-user/{userName}/all`).
	 * Supports `pageNumber`, `pageSize`, `sortType` and `sortDirection`; needs `auth`.
	 */
	async byUser(username: string, options: CuratedDeckListOptions = {}): Promise<CuratedDeckListPageType> {
		this.requireSession('byUser');
		const path = Input.path(username, 'username');
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		Query.optional(parameters, 'sortType', options.sortType);
		Query.optional(parameters, 'sortDirection', options.sortDirection);
		this.reader.validateInput('curatedDecksByUser', { options, username });
		const response = await this.reader.json(
			'curatedDecksByUser',
			Query.withParameters(`${API_BASE_URL}/v1/curated-decks/by-user/${path}/all`, parameters),
			{ method: 'GET' }
		);

		return response.curatedDeckLists;
	}

	/**
	 * Lists one page of the decks in a curated list
	 * (`GET /v1/curated-decks/{id}/decks`). Needs `auth`.
	 */
	async decks(id: string, options: PaginationOptions = {}): Promise<CuratedDeckDecksPageType> {
		this.requireSession('decks');
		const path = Input.path(id, 'id');
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		this.reader.validateInput('curatedDecksDecks', { id, options });
		const response = await this.reader.json(
			'curatedDecksDecks',
			Query.withParameters(`${API_BASE_URL}/v1/curated-decks/${path}/decks`, parameters),
			{ method: 'GET' }
		);

		return response.decks;
	}

	/**
	 * Reads one curated list (`GET /v1/curated-decks/{id}`), including its first
	 * page of decks. Needs `auth`.
	 */
	async get(id: string): Promise<CuratedDeckDetailType> {
		this.requireSession('get');
		const path = Input.path(id, 'id');
		this.reader.validateInput('curatedDecksGet', { id });
		const response = await this.reader.json('curatedDecksGet', `${API_BASE_URL}/v1/curated-decks/${path}`, {
			method: 'GET',
		});

		return response.curatedDeckList;
	}

	/**
	 * Lists the curated deck lists (formerly bookmarks) owned by the signed-in
	 * account (`GET /v1/curated-decks`). Needs `auth`.
	 */
	async list(options: CuratedDeckListOptions = {}): Promise<CuratedDeckListPageType> {
		this.requireSession('list');
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		Query.optional(parameters, 'sortType', options.sortType);
		Query.optional(parameters, 'sortDirection', options.sortDirection);
		this.reader.validateInput('curatedDecksList', { options });
		const response = await this.reader.json(
			'curatedDecksList',
			Query.withParameters(`${API_BASE_URL}/v1/curated-decks`, parameters),
			{ method: 'GET' }
		);

		return response.curatedDeckLists;
	}

	/**
	 * Reads the viewer state (`notes`, `isLiked`, `isPinned`) for one curated
	 * list (`GET /v1/curated-decks/{id}/viewer`). Needs `auth`.
	 */
	async viewer(id: string): Promise<CuratedDeckViewerType> {
		this.requireSession('viewer');
		const path = Input.path(id, 'id');
		this.reader.validateInput('curatedDecksViewer', { id });

		return this.reader.json('curatedDecksViewer', `${API_BASE_URL}/v1/curated-decks/${path}/viewer`, {
			method: 'GET',
		});
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`curatedDecks.${method}() needs a session`);
		}
	}
}

export default CuratedDecksApi;
