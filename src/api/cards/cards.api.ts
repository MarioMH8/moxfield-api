import { NotFoundMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	CardEditionType,
	CardLookupOptions,
	CardNamedOptions,
	CardPricePointType,
	CardRulingType,
	CardScanOptions,
	CardScanType,
	CardSearchOptions,
	CardSearchType,
	CardType,
	CheapestPrintingsType,
} from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

class CardsApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Resolves one card from its Moxfield id or its Scryfall id. The answer is
	 * the card itself, unwrapped from the `card` field Moxfield sends.
	 *
	 * The id is a printing id or a Scryfall id, not a `uniqueCardId`: the two
	 * share one namespace, so a `uniqueCardId` can resolve the printing of another
	 * card. `bySet()` is the same read by set code and collector number, and
	 * `lookup()` by name.
	 *
	 * @param id Moxfield card id (or Scryfall id) to resolve.
	 * @throws {TypeError} When the id is blank.
	 * @throws {MoxfieldError} `404` for an unknown id.
	 */
	async byId(id: string): Promise<CardType> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('cardsById', { id });
		const { card } = await this.reader.json('cardsById', `${API_BASE_URL}/v1/cards/${path}`, { method: 'GET' });

		return card;
	}

	/**
	 * Resolves one card from its set code and collector number. The answer is the
	 * card itself, unwrapped from the `card` field Moxfield sends.
	 *
	 * @param set Set code, for example `mh1`.
	 * @param collectorNumber Collector number inside the set, for example `254`.
	 * @throws {TypeError} When the set code or the collector number is blank.
	 * @throws {MoxfieldError} `404` for an unknown set and number pair.
	 */
	async bySet(set: string, collectorNumber: number | string): Promise<CardType> {
		const code = Input.path(set, 'set');
		const number = Input.path(collectorNumber.toString(), 'collectorNumber');
		this.reader.validateInput('cardsBySet', { collectorNumber, set });
		const { card } = await this.reader.json('cardsBySet', `${API_BASE_URL}/v1/cards/${code}/${number}`, {
			method: 'GET',
		});

		return card;
	}

	/**
	 * Answers, per card and per provider, the printing Moxfield considers the
	 * cheapest. The answer is the map keyed by `uniqueCardId`, unwrapped from the
	 * `cheapestPrintings` field the endpoint sends.
	 *
	 * `uniqueCardIds` is sent as one comma-separated list, so the whole
	 * collection is resolved in a single request.
	 *
	 * @param uniqueCardIds Oracle identities to resolve, at least one.
	 * @throws {TypeError} When the list is empty or one of its values is blank.
	 */
	async cheapestPrintings(uniqueCardIds: string[]): Promise<CheapestPrintingsType> {
		if (uniqueCardIds.length === 0) {
			throw new TypeError('uniqueCardIds must not be empty');
		}

		const ids = uniqueCardIds.map(id => Input.required(id, 'uniqueCardId')).join(',');
		const parameters = new URLSearchParams({ uniqueCardIds: ids });
		const url = Query.withParameters(`${API_BASE_URL}/v1/cards/cheapest-printings`, parameters);
		this.reader.validateInput('cardsCheapestPrintings', { uniqueCardIds });
		const { cheapestPrintings } = await this.reader.json('cardsCheapestPrintings', url, { method: 'GET' });

		return cheapestPrintings;
	}

	/**
	 * Reads the card page payload: the card itself plus every printing Moxfield
	 * knows for its `uniqueCardId`. The card is the printing Moxfield picks as
	 * the default, so `editions` is what tells them apart.
	 *
	 * @param id Printing id, the `id` field of a card. A `uniqueCardId` is not
	 * interchangeable with it: both live in one namespace, so one can resolve the
	 * printing of another card.
	 * @throws {TypeError} When the id is blank.
	 * @throws {MoxfieldError} `404` for an unknown id.
	 */
	async details(id: string): Promise<{ card: CardType; editions: CardEditionType[] }> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('cardsDetails', { id });

		return this.reader.json('cardsDetails', `${API_BASE_URL}/v2/cards/details/${path}`, { method: 'GET' });
	}

	/**
	 * Lists every printing of one card, identified by its `uniqueCardId`.
	 *
	 * This is the printing list on its own; `details()` returns the same shape
	 * next to the card, so prefer it when the card is needed as well.
	 *
	 * @param uniqueCardId Oracle identity shared by every printing of the card.
	 * @throws {TypeError} When the id is blank.
	 */
	async editions(uniqueCardId: string): Promise<CardEditionType[]> {
		const path = Input.path(uniqueCardId, 'uniqueCardId');
		this.reader.validateInput('cardsEditions', { uniqueCardId });

		return this.reader.json('cardsEditions', `${API_BASE_URL}/v3/cards/editions/${path}`, { method: 'GET' });
	}

	/**
	 * Resolves one printing by name and, optionally, by set and collector
	 * number. The answer is the card itself, not a page: `uniqueCardId` is the
	 * oracle identity shared by every printing and `id` is the printing.
	 *
	 * Without `set` Moxfield answers the printing it considers the default, which
	 * is not necessarily the original one; pass `set` and `collectorNumber` when
	 * the printing matters.
	 *
	 * @param options Card name (required), set code and collector number.
	 * @throws {TypeError} When the name is blank.
	 * @throws {MoxfieldError} `404` when Moxfield has no card for the name and set.
	 */
	async lookup(options: CardLookupOptions): Promise<CardType> {
		const parameters = new URLSearchParams({ name: Input.required(options.name, 'name') });
		Query.optional(parameters, 'set', options.set);
		Query.optional(parameters, 'cn', options.collectorNumber?.toString());

		const url = Query.withParameters(`${API_BASE_URL}/v2/cards/lookup`, parameters);
		this.reader.validateInput('cardsLookup', { options });

		return this.reader.json('cardsLookup', url, { method: 'GET' });
	}

	/**
	 * Resolves a card from a partial name, the way the deck editor's card box
	 * does, and answers the best match as a card.
	 *
	 * This is the fuzzy endpoint; `cardsNamed.findByName()` is the plural search
	 * (`GET /v3/cards/named`) and `lookup()` is the exact one.
	 *
	 * Moxfield answers `200` with a `null` body when the fuzzy name resolves to
	 * nothing, or with a not-found error object when the name is ambiguous; both
	 * become `NotFoundMoxfieldError`.
	 *
	 * @param fuzzy Partial card name, for example `sol rin`.
	 * @param options Set code to restrict the answer to one set.
	 * @throws {TypeError} When the name is blank.
	 * @throws {NotFoundMoxfieldError} When Moxfield has no card for the name.
	 */
	async named(fuzzy: string, options: CardNamedOptions = {}): Promise<CardType> {
		const parameters = new URLSearchParams({ fuzzy: Input.required(fuzzy, 'fuzzy') });
		Query.optional(parameters, 'set', options.set);

		const url = Query.withParameters(`${API_BASE_URL}/v2/cards/named`, parameters);
		this.reader.validateInput('cardsNamedFuzzy', { fuzzy, options });
		const result = await this.reader.json('cardsNamedFuzzy', url, { method: 'GET' });
		if (result === null || !('uniqueCardId' in result)) {
			throw new NotFoundMoxfieldError();
		}

		return result;
	}

	/**
	 * Reads the price history of one printing, one point per day, in the order
	 * Moxfield returns them (oldest first in the observed payload). Each point
	 * carries whatever providers had a price that day, so a missing provider is
	 * an absent value, not a zero.
	 *
	 * @param id Printing id (`id`), not the `uniqueCardId`.
	 * @throws {TypeError} When the id is blank.
	 */
	async prices(id: string): Promise<CardPricePointType[]> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('cardsPrices', { id });

		return this.reader.json('cardsPrices', `${API_BASE_URL}/v2/cards/${path}/prices`, { method: 'GET' });
	}

	/**
	 * Lists the official rulings of one card, identified by its `uniqueCardId`, in
	 * the order Moxfield returns them. A card without rulings answers an empty
	 * list, so an empty array is not an error.
	 *
	 * @param uniqueCardId Oracle identity shared by every printing of the card.
	 * @throws {TypeError} When the id is blank.
	 */
	async rulings(uniqueCardId: string): Promise<CardRulingType[]> {
		const path = Input.path(uniqueCardId, 'uniqueCardId');
		this.reader.validateInput('cardsRulings', { uniqueCardId });

		return this.reader.json('cardsRulings', `${API_BASE_URL}/v3/cards/rulings/${path}`, { method: 'GET' });
	}

	/**
	 * Resolves a card from the name a card scanner read, the way the scan feature
	 * of the deck editor does, and reports the kind of match Moxfield found.
	 *
	 * The scanner sends the name it read and, when its local index knows them,
	 * the set code and collector number printed on the card. Moxfield resolves
	 * the name first: a matching set and collector number answer `exact`; a set
	 * that matches but a missing or wrong collector number answers `set` from
	 * that set; a set or collector number that does not apply answers
	 * `fallback` with Moxfield's default printing. Only an unknown name throws a
	 * `MoxfieldError` with status `404`.
	 *
	 * @param name Card name read by the scanner.
	 * @param options Set code and collector number, when the scanner knows them.
	 * @throws {TypeError} When the name is blank, or when `collectorNumber` is
	 *   given without a `set`.
	 */
	async scan(name: string, options: CardScanOptions = {}): Promise<CardScanType> {
		const parameters = new URLSearchParams({ name: Input.required(name, 'name') });
		const set = Input.optional(options.set);
		const collectorNumber = Input.optional(options.collectorNumber?.toString());
		if (collectorNumber !== undefined && set === undefined) {
			throw new TypeError('set is required when collectorNumber is given');
		}

		Query.optional(parameters, 'set', set);
		Query.optional(parameters, 'cn', collectorNumber);

		const url = Query.withParameters(`${API_BASE_URL}/v1/card-scanning/lookup`, parameters);
		this.reader.validateInput('cardsScan', { name, options });

		return this.reader.json('cardsScan', url, { method: 'GET' });
	}

	/**
	 * Runs a Scryfall-style query against the public card search and returns one
	 * page of matching cards with the total Moxfield counted.
	 *
	 * The endpoint pages with `page` (one-based) and answers a fixed page of
	 * cards, so there is no page size to configure; `hasMore` tells whether
	 * another page exists. An empty query is rejected before any request is made.
	 *
	 * Moxfield answers `200` with a not-found object when the query matches nothing;
	 * that becomes `NotFoundMoxfieldError`.
	 *
	 * @param query Scryfall syntax, for example `t:goblin cmc<=2` or `sol ring`.
	 * @param options Page number, starting at 1.
	 * @throws {TypeError} When the query is blank or the page number is not a positive integer.
	 * @throws {NotFoundMoxfieldError} When the query matches no cards.
	 */
	async search(query: string, options: CardSearchOptions = {}): Promise<CardSearchType> {
		const parameters = new URLSearchParams({ q: Input.required(query, 'query') });
		if (options.pageNumber !== undefined) {
			parameters.set('page', String(Pagination.pageNumber(options.pageNumber)));
		}

		const url = Query.withParameters(`${API_BASE_URL}/v2/cards/search`, parameters);
		this.reader.validateInput('cardsSearch', { options, query });
		const result = await this.reader.json('cardsSearch', url, { method: 'GET' });
		if (!('data' in result)) {
			throw new NotFoundMoxfieldError();
		}

		return result;
	}
}

export default CardsApi;
