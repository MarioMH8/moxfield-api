import { z } from 'zod';
import { createZodFetcher } from 'zod-fetch';

import type { FetcherType } from '../../fetcher';
import createMoxfieldFetcher from '../../fetcher';
import type { HubSearchType } from '../../schema';
import { HubSearchSchema } from '../../schema';
import API_BASE_URL from '../base-url';

const hubListOptionsSchema = z.object({
	/**
	 * Case-insensitive substring match on the hub name, not an exact name:
	 * `commander` matches only `cEDH`, `Com` matches nine hubs.
	 */
	filter: z.string().trim().optional(),
	pageNumber: z.number().int().positive().optional(),
	pageSize: z.number().int().min(1).max(100).optional(),
});

type HubListOptions = z.input<typeof hubListOptionsSchema>;

class HubsApi {
	private readonly fetchWithZod: ReturnType<typeof createZodFetcher>;

	constructor(fetcher: FetcherType = fetch) {
		this.fetchWithZod = createZodFetcher(createMoxfieldFetcher(fetcher));
	}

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
		const { filter, pageNumber, pageSize } = hubListOptionsSchema.parse(options);

		const parameters = new URLSearchParams();
		if (filter !== undefined && filter !== '') {
			parameters.set('filter', filter);
		}
		if (pageNumber !== undefined) {
			parameters.set('pageNumber', String(pageNumber));
		}
		if (pageSize !== undefined) {
			parameters.set('pageSize', String(pageSize));
		}

		const query = parameters.toString();
		const url = `${API_BASE_URL}/v1/hubs${query === '' ? '' : `?${query}`}`;

		return this.fetchWithZod(HubSearchSchema, url, { method: 'GET' });
	}
}

export default HubsApi;
export type { HubListOptions };
