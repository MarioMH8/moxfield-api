import type { PaginationOptions } from '../pagination.options';

export interface HubListOptions extends PaginationOptions {
	/**
	 * Case-insensitive substring match on the hub name, not an exact name:
	 * `commander` matches only `cEDH`, `Com` matches nine hubs.
	 */
	filter?: string | undefined;
}
