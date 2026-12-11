import type { ResponseReader } from '../../reader/response-reader.type';
import type { HubSearchType } from '../../schema/types';
import API_BASE_URL from '../base-url';
import Pagination from '../pagination';

interface HubListOptions {
	/**
	 * Case-insensitive substring match on the hub name, not an exact name:
	 * `commander` matches only `cEDH`, `Com` matches nine hubs.
	 */
	filter?: string | undefined;
	pageNumber?: number | undefined;
	pageSize?: number | undefined;
}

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
		const { filter, pageNumber, pageSize } = options;

		const parameters = new URLSearchParams();
		const trimmedFilter = filter?.trim();
		if (trimmedFilter !== undefined && trimmedFilter !== '') {
			parameters.set('filter', trimmedFilter);
		}
		if (pageNumber !== undefined) {
			parameters.set('pageNumber', String(Pagination.pageNumber(pageNumber)));
		}
		if (pageSize !== undefined) {
			parameters.set('pageSize', String(Pagination.pageSize(pageSize)));
		}

		const query = parameters.toString();
		const url = `${API_BASE_URL}/v1/hubs${query === '' ? '' : `?${query}`}`;

		return this.reader.json('hubsList', url, { method: 'GET' });
	}
}

export type { HubListOptions };
export default HubsApi;
