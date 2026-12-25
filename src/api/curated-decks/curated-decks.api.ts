import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	CuratedDeckAddDeckOptions,
	CuratedDeckCreatedType,
	CuratedDeckCreateOptions,
	CuratedDeckDecksPageType,
	CuratedDeckDetailType,
	CuratedDeckListOptions,
	CuratedDeckListPageType,
	CuratedDeckUpdateOptions,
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
	 * Adds one deck to a curated list (`POST /v1/curated-decks/{id}/decks`).
	 * `deckId` is the internal deck id; `folder` is an optional label inside the
	 * list. Needs `auth` and answers without a body.
	 */
	async addDeck(id: string, options: CuratedDeckAddDeckOptions): Promise<void> {
		this.requireSession('addDeck');
		const path = Input.path(id, 'id');
		const payload: Record<string, unknown> = { deckId: Input.required(options.deckId, 'deckId') };
		if (options.folder !== undefined) {
			payload['folder'] = options.folder;
		}
		this.reader.validateInput('curatedDecksAddDeck', { id, options });

		await this.reader.empty('curatedDecksAddDeck', `${API_BASE_URL}/v1/curated-decks/${path}/decks`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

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
	 * Creates a curated list (`POST /v1/curated-decks`) with a required name and
	 * optional description, notes, visibility and initial deck. Returns the new
	 * list id. Needs `auth`.
	 */
	async create(options: CuratedDeckCreateOptions): Promise<CuratedDeckCreatedType> {
		this.requireSession('create');
		const payload: Record<string, unknown> = { name: Input.required(options.name, 'name') };
		if (options.description !== undefined) {
			payload['description'] = options.description;
		}
		if (options.notes !== undefined) {
			payload['notes'] = options.notes;
		}
		if (options.visibility !== undefined) {
			payload['visibility'] = options.visibility;
		}
		if (options.deckId !== undefined) {
			payload['deckId'] = options.deckId;
		}
		this.reader.validateInput('curatedDecksCreate', { options });

		return this.reader.json('curatedDecksCreate', `${API_BASE_URL}/v1/curated-decks`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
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
	 * Deletes one curated list (`DELETE /v1/curated-decks/{id}`). Needs `auth`
	 * and answers without a body.
	 */
	async delete(id: string): Promise<void> {
		this.requireSession('delete');
		const path = Input.path(id, 'id');
		this.reader.validateInput('curatedDecksDelete', { id });

		await this.reader.empty('curatedDecksDelete', `${API_BASE_URL}/v1/curated-decks/${path}`, {
			method: 'DELETE',
		});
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
	 * Likes one curated list (`POST /v1/curated-decks/{id}/like`). Needs `auth`
	 * and answers without a body; liking your own list is rejected by Moxfield.
	 */
	async like(id: string): Promise<void> {
		this.requireSession('like');
		const path = Input.path(id, 'id');
		this.reader.validateInput('curatedDecksLike', { id });

		await this.reader.empty('curatedDecksLike', `${API_BASE_URL}/v1/curated-decks/${path}/like`, {
			method: 'POST',
		});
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
	 * Removes one deck from a curated list
	 * (`DELETE /v1/curated-decks/{id}/decks/{deckId}`). Both ids are encoded and
	 * required; needs `auth` and answers without a body.
	 */
	async removeDeck(id: string, deckId: string): Promise<void> {
		this.requireSession('removeDeck');
		const path = Input.path(id, 'id');
		const deckPath = Input.path(deckId, 'deckId');
		this.reader.validateInput('curatedDecksRemoveDeck', { deckId, id });

		await this.reader.empty(
			'curatedDecksRemoveDeck',
			`${API_BASE_URL}/v1/curated-decks/${path}/decks/${deckPath}`,
			{ method: 'DELETE' }
		);
	}

	/**
	 * Removes the like from one curated list
	 * (`POST /v1/curated-decks/{id}/unlike`). Needs `auth` and answers without
	 * a body.
	 */
	async unlike(id: string): Promise<void> {
		this.requireSession('unlike');
		const path = Input.path(id, 'id');
		this.reader.validateInput('curatedDecksUnlike', { id });

		await this.reader.empty('curatedDecksUnlike', `${API_BASE_URL}/v1/curated-decks/${path}/unlike`, {
			method: 'POST',
		});
	}

	/**
	 * Updates one curated list (`PUT /v1/curated-decks/{id}`). Only defined
	 * fields are sent; needs `auth` and answers without a body.
	 */
	async update(id: string, options: CuratedDeckUpdateOptions): Promise<void> {
		this.requireSession('update');
		const path = Input.path(id, 'id');
		const payload: Record<string, unknown> = {};
		if (options.name !== undefined) {
			payload['name'] = Input.required(options.name, 'name');
		}
		if (options.description !== undefined) {
			payload['description'] = options.description;
		}
		if (options.notes !== undefined) {
			payload['notes'] = options.notes;
		}
		if (options.visibility !== undefined) {
			payload['visibility'] = options.visibility;
		}
		this.reader.validateInput('curatedDecksUpdate', { id, options });

		await this.reader.empty('curatedDecksUpdate', `${API_BASE_URL}/v1/curated-decks/${path}`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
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
