import type { ResponseReader } from '../../reader/response-reader.type';
import type { HubListOptions, HubSearchType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';
import Query from '../query';

class HubsApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Single-page wrapper around `GET /v1/hubs`. Returns the API response as-is,
	 * including its pagination metadata.
	 *
	 * `filter` is a case-insensitive substring match on the hub name, not an
	 * exact name, so `Commander` already finds `cEDH`. An empty (or blank) filter
	 * lists every hub instead of filtering, so it is never sent as a parameter.
	 *
	 * Listing is the only hub read: there is no endpoint to fetch a single hub
	 * (`GET /v1/hubs/{id}` answers `405`). Once you have a hub name, use it as
	 * `deckSearch.search({ hubName })`.
	 */
	async list(options: HubListOptions = {}): Promise<HubSearchType> {
		const parameters = new URLSearchParams();
		Query.optional(parameters, 'filter', options.filter);
		Pagination.append(parameters, options);

		const url = Query.withParameters(`${API_BASE_URL}/v1/hubs`, parameters);
		this.reader.validateInput('hubsList', { options });

		return this.reader.json('hubsList', url, { method: 'GET' });
	}
}

export default HubsApi;
