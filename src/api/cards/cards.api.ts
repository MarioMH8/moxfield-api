import type { ResponseReader } from '../../reader/response-reader.type';
import type { CardSearchType } from '../../schema/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';
import type { CardSearchOptions } from './cards.options';

class CardsApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Runs a Scryfall-style query against the public card search and returns one
	 * page of matching cards with the total Moxfield counted.
	 *
	 * The endpoint pages with `page` (one-based) and answers a fixed page of
	 * cards, so there is no page size to configure; `hasMore` tells whether
	 * another page exists. An empty query is rejected before any request is made.
	 *
	 * @param query Scryfall syntax, for example `t:goblin cmc<=2` or `sol ring`.
	 * @param options Page number, starting at 1.
	 * @throws {TypeError} When the query is blank or the page number is not a positive integer.
	 */
	async search(query: string, options: CardSearchOptions = {}): Promise<CardSearchType> {
		const parameters = new URLSearchParams({ q: Input.required(query, 'query') });
		if (options.pageNumber !== undefined) {
			parameters.set('page', String(Pagination.pageNumber(options.pageNumber)));
		}

		const url = Query.withParameters(`${API_BASE_URL}/v2/cards/search`, parameters);

		return this.reader.json('cardsSearch', url, { method: 'GET' });
	}
}

export default CardsApi;
