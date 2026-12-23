import type { AccountSession } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	AccountWishListType,
	PreferredPrintingPageType,
	PreferredPrintingSetOptions,
	PreferredPrintingsImportOptions,
	PreferredPrintingsOptions,
	PreferredPrintingType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

const WISHLIST_URL = `${API_BASE_URL}/v3/wishlist`;
const PREFERRED_PRINTINGS_URL = `${API_BASE_URL}/preferred-printings`;

class WishlistApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: AccountSession
	) {}

	/**
	 * Clears every preferred printing of the account
	 * (`DELETE /preferred-printings`). Moxfield answers without a body; read
	 * `preferredPrintings()` again to see the empty list.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async clearPreferredPrintings(): Promise<void> {
		this.requireSession('clearPreferredPrintings');

		await this.reader.empty('wishlistClearPreferredPrintings', PREFERRED_PRINTINGS_URL, { method: 'DELETE' });
	}

	/**
	 * Reads the account's wish list (`GET /v3/wishlist`): the deck Moxfield
	 * keeps for every user plus the signed-in viewer's state for it, which is
	 * the same pair `account.startup()` returns as `wishList`.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async get(): Promise<AccountWishListType> {
		this.requireSession('get');

		return this.reader.json('wishlistGet', WISHLIST_URL, { method: 'GET' });
	}

	/**
	 * Derives the account's preferred printings from the cards already in its
	 * collection (`POST /preferred-printings/import-from-collection`). When
	 * `clearExisting` is true the current preferred printings are replaced.
	 * Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async importFromCollection(options: PreferredPrintingsImportOptions = {}): Promise<void> {
		this.requireSession('importFromCollection');
		const parameters = new URLSearchParams();
		if (options.clearExisting !== undefined) {
			parameters.set('clearExisting', String(options.clearExisting));
		}
		this.reader.validateInput('wishlistImportFromCollection', { options });

		await this.reader.empty(
			'wishlistImportFromCollection',
			Query.withParameters(`${PREFERRED_PRINTINGS_URL}/import-from-collection`, parameters),
			{ method: 'POST' }
		);
	}

	/**
	 * Reads the preferred printing of one card
	 * (`GET /preferred-printings/{uniqueCardId}`). `uniqueCardId` is the card
	 * id, not a printing id, and the answer is the preferred printing entry
	 * with its printing id, finish, timestamps and full card.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async preferredPrinting(uniqueCardId: string): Promise<PreferredPrintingType> {
		this.requireSession('preferredPrinting');
		const path = Input.path(uniqueCardId, 'uniqueCardId');
		this.reader.validateInput('wishlistPreferredPrinting', { uniqueCardId });

		return this.reader.json('wishlistPreferredPrinting', `${PREFERRED_PRINTINGS_URL}/${path}`, { method: 'GET' });
	}

	/**
	 * Lists the account's preferred printings (`GET /preferred-printings`), one
	 * page at a time. Each entry is the card, the finish the account prefers
	 * for it and the `uniqueCardId` the write methods take.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async preferredPrintings(options: PreferredPrintingsOptions = {}): Promise<PreferredPrintingPageType> {
		this.requireSession('preferredPrintings');
		const parameters = new URLSearchParams();
		Query.optional(parameters, 'filter', options.filter);
		Pagination.append(parameters, options);
		this.reader.validateInput('wishlistPreferredPrintings', { options });

		return this.reader.json(
			'wishlistPreferredPrintings',
			Query.withParameters(PREFERRED_PRINTINGS_URL, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 * Removes the preferred printing of one card
	 * (`DELETE /preferred-printings/{uniqueCardId}`). Moxfield answers without
	 * a body; read `preferredPrintings()` again to see the list without it.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async removePreferredPrinting(uniqueCardId: string): Promise<void> {
		this.requireSession('removePreferredPrinting');
		const path = Input.path(uniqueCardId, 'uniqueCardId');
		this.reader.validateInput('wishlistRemovePreferredPrinting', { uniqueCardId });

		await this.reader.empty('wishlistRemovePreferredPrinting', `${PREFERRED_PRINTINGS_URL}/${path}`, {
			method: 'DELETE',
		});
	}

	/**
	 * Sets the preferred printing of one card
	 * (`PUT /preferred-printings/{uniqueCardId}`). `uniqueCardId` is the card
	 * id in the path, while `options.cardId` is the printing id and
	 * `options.finish` the preferred finish. Moxfield answers without a body.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` instead of sending an anonymous request.
	 */
	async setPreferredPrinting(uniqueCardId: string, options: PreferredPrintingSetOptions): Promise<void> {
		this.requireSession('setPreferredPrinting');
		const path = Input.path(uniqueCardId, 'uniqueCardId');
		const payload = {
			cardId: Input.required(options.cardId, 'cardId'),
			finish: options.finish,
		};
		this.reader.validateInput('wishlistSetPreferredPrinting', { options, uniqueCardId });

		await this.reader.empty('wishlistSetPreferredPrinting', `${PREFERRED_PRINTINGS_URL}/${path}`, {
			body: JSON.stringify(payload),
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * The session every wish list and preferred-printing method needs. A
	 * missing one fails here, before any request, instead of turning into an
	 * anonymous call that Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`wishlist.${method}() needs a session`);
		}
	}
}

export default WishlistApi;
