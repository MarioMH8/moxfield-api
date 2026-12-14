import type { ResponseReader } from '../../reader/response-reader.type';
import type { DeckOverviewType } from '../../schema/types';
import API_BASE_URL from '../base-url';

class DecksApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Fetches every deck in the signed-in user's library, including private and
	 * unlisted decks that an anonymous request cannot see.
	 *
	 * Requires `auth`: without a session Moxfield answers `401` and this throws
	 * `UnauthenticatedMoxfieldError`. The response also carries the pinned deck
	 * ids, which reference the internal `decks[].id`, not `decks[].publicId`.
	 */
	async list(): Promise<DeckOverviewType> {
		return this.reader.json('decksList', `${API_BASE_URL}/v3/decks`, { method: 'GET' });
	}
}

export default DecksApi;
