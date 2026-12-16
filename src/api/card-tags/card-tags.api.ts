import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { CardTagPageType, CardTagRenameResultType, RecentTagsType } from '../../schemas/output/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import type { PaginationOptions } from '../pagination.options';
import Query from '../query';
import type { CardTagDeleteOptions, CardTagsOptions, CardTagUpdateOptions } from './card-tags.options';

class CardTagsApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Deletes one card tag (`DELETE /card-tags/{id}`). The query carries the
	 * filters of the list the caller is looking at, so Moxfield answers the
	 * page that replaces it. A tag that belongs to a deck sends its `deckId`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async delete(id: string, options: CardTagDeleteOptions = {}): Promise<CardTagPageType> {
		this.requireSession('delete');

		const parameters = new URLSearchParams();
		Query.optional(parameters, 'deckId', options.deckId);
		Query.optional(parameters, 'filterDeckId', options.filterDeckId);
		Query.optional(parameters, 'filter', options.filter);
		Query.optional(parameters, 'pricingProvider', options.pricingProvider);
		Pagination.append(parameters, options);

		return this.reader.json(
			'tagsDelete',
			Query.withParameters(`${API_BASE_URL}/card-tags/${Input.path(id, 'id')}`, parameters),
			{ method: 'DELETE' }
		);
	}

	/**
	 * Deletes every tag of the account, global and per-deck
	 * (`DELETE /card-tags/all`). Moxfield answers without a body, so list the
	 * tags again to see what remains.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async deleteAll(): Promise<void> {
		this.requireSession('deleteAll');

		await this.reader.empty('tagsDeleteAll', `${API_BASE_URL}/card-tags/all`, { method: 'DELETE' });
	}

	/**
	 * Deletes every deck-specific tag of one deck (`DELETE /decks/{id}/card-tags`)
	 * without touching the global tags of its cards. Moxfield answers without a
	 * body, so list the tags again to see what remains.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async deleteDeck(internalId: string): Promise<void> {
		this.requireSession('deleteDeck');

		await this.reader.empty(
			'tagsDeleteDeck',
			`${API_BASE_URL}/decks/${Input.path(internalId, 'internalId')}/card-tags`,
			{ method: 'DELETE' }
		);
	}

	/**
	 * Deletes every global tag of the account (`DELETE /card-tags`) without
	 * touching the deck-specific tags. Moxfield answers without a body, so
	 * list the tags again to see what remains.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async deleteGlobal(): Promise<void> {
		this.requireSession('deleteGlobal');

		await this.reader.empty('tagsDeleteGlobal', `${API_BASE_URL}/card-tags`, { method: 'DELETE' });
	}

	/**
	 * Lists one page of the signed-in account's card tags (`GET /card-tags`),
	 * optionally narrowed to one deck and/or a case-insensitive filter on the
	 * tag or card name.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async list(options: CardTagsOptions = {}): Promise<CardTagPageType> {
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		Query.optional(parameters, 'deckId', options.deckId);
		Query.optional(parameters, 'filter', options.filter);
		Query.optional(parameters, 'pricingProvider', options.pricingProvider);

		return this.reader.json('tagsList', Query.withParameters(`${API_BASE_URL}/card-tags`, parameters), {
			method: 'GET',
		});
	}

	/**
	 * Lists the most recent tag names of the cards of the account
	 * (`GET /v1/cards/tags`), one page at a time. The deck builder shows them
	 * as the global tag suggestions of its quick-tag menu.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async recentCardTags(options: PaginationOptions = {}): Promise<RecentTagsType> {
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);

		return this.reader.json('tagsRecentCards', Query.withParameters(`${API_BASE_URL}/v1/cards/tags`, parameters), {
			method: 'GET',
		});
	}

	/**
	 * Lists the most recent tag names of one deck (`GET /v1/decks/{id}/tags`),
	 * one page at a time. `internalId` is the internal `decks[].id` from
	 * `decks.list()`, not the `publicId`.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`.
	 */
	async recentDeckTags(internalId: string, options: PaginationOptions = {}): Promise<RecentTagsType> {
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);

		return this.reader.json(
			'tagsRecentDeck',
			Query.withParameters(`${API_BASE_URL}/v1/decks/${Input.path(internalId, 'internalId')}/tags`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Renames every tag called `oldName` into `newName` (`PUT /card-tags/rename`),
	 * across the global and deck tags of the account. Both names are trimmed
	 * and required. The answer counts how many global and deck tags were renamed
	 * or removed while collapsing the old name into the new one.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async rename(oldName: string, newName: string): Promise<CardTagRenameResultType> {
		this.requireSession('rename');

		const payload = {
			newName: Input.required(newName, 'newName'),
			oldName: Input.required(oldName, 'oldName'),
		};

		return this.reader.json('tagsRename', `${API_BASE_URL}/card-tags/rename`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Renames one card tag (`PUT /card-tags/{id}`). The tag of a deck needs its
	 * `deckId` in the query, which the tag carries as `deck.id`; a global tag
	 * omits it. Moxfield answers without a body, so list the tags again to see
	 * the new name.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async update(id: string, options: CardTagUpdateOptions): Promise<void> {
		this.requireSession('update');

		const parameters = new URLSearchParams();
		Query.optional(parameters, 'deckId', options.deckId);

		await this.reader.empty(
			'tagsUpdate',
			Query.withParameters(`${API_BASE_URL}/card-tags/${Input.path(id, 'id')}`, parameters),
			{
				body: JSON.stringify({ name: Input.required(options.name, 'name') }),
				headers: { 'Content-Type': 'application/json' },
				method: 'PUT',
			}
		);
	}

	/**
	 * The session every tags method needs. A missing one fails here, before any
	 * request, instead of turning into an anonymous call that Moxfield answers
	 * with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`tags.${method}() needs a session`);
		}
	}
}

export default CardTagsApi;
