import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { DeckFolderType } from '../../schema/types';
import API_BASE_URL from '../base-url';
import Input from '../input';

class DeckFoldersApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Adds a deck to one folder (`POST /v1/deck-folders/{folderId}/decks/{deckId}`).
	 * `folderId` is the folder `id` from `decks.folders()` and `deckId` the
	 * internal deck id from `decks.list()`. Moxfield answers without a body, so
	 * read the library again to see the deck in its folder.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async addDeck(folderId: string, deckId: string): Promise<void> {
		this.requireSession('addDeck');

		await this.reader.empty(
			'deckFoldersAddDeck',
			`${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}/decks/${Input.path(deckId, 'deckId')}`,
			{ method: 'POST' }
		);
	}

	/**
	 * Creates a deck folder (`POST /v1/deck-folders`). `name` is the full path
	 * (`Commander/Precons` for a nested folder); Moxfield returns the folder it
	 * created. Needs `auth`; without a session it throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async create(name: string): Promise<DeckFolderType> {
		this.requireSession('create');

		return this.reader.json('deckFoldersCreate', `${API_BASE_URL}/v1/deck-folders`, {
			body: JSON.stringify({ name: Input.required(name, 'name') }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Deletes a deck folder (`DELETE /v1/deck-folders/{id}`). A blank id is
	 * rejected before sending; Moxfield answers without a body, so read the
	 * library again to see the remaining folders.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async delete(folderId: string): Promise<void> {
		this.requireSession('delete');

		await this.reader.empty(
			'deckFoldersDelete',
			`${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}`,
			{ method: 'DELETE' }
		);
	}

	/**
	 * Removes a deck from one folder (`DELETE /v1/deck-folders/{folderId}/decks/{deckId}`).
	 * `folderId` is the folder `id` and `deckId` the internal deck id. Moxfield
	 * answers without a body, so read the library again to see the change.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async removeDeck(folderId: string, deckId: string): Promise<void> {
		this.requireSession('removeDeck');

		await this.reader.empty(
			'deckFoldersRemoveDeck',
			`${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}/decks/${Input.path(deckId, 'deckId')}`,
			{ method: 'DELETE' }
		);
	}

	/**
	 * Renames one deck folder (`PUT /v1/deck-folders/{id}`). `name` is the full
	 * path, trimmed and required; Moxfield returns the updated folder. Needs
	 * `auth`; without a session it throws `UnauthenticatedMoxfieldError` before
	 * sending the request.
	 */
	async update(folderId: string, name: string): Promise<DeckFolderType> {
		this.requireSession('update');

		return this.reader.json(
			'deckFoldersUpdate',
			`${API_BASE_URL}/v1/deck-folders/${Input.path(folderId, 'folderId')}`,
			{
				body: JSON.stringify({ name: Input.required(name, 'name') }),
				headers: { 'Content-Type': 'application/json' },
				method: 'PUT',
			}
		);
	}

	/**
	 * The session every folder mutation needs. A missing one fails here,
	 * before any request, instead of turning into an anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`deckFolders.${method}() needs a session`);
		}
	}
}

export default DeckFoldersApi;
