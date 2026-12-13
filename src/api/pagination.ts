const MAXIMUM_PAGE_SIZE = 100;

/**
 * Pagination values are typed, but a JavaScript caller, or a value computed at
 * runtime, can still reach Moxfield with a page number or size it answers with
 * `400`. They are checked before the request is built.
 */
class Pagination {
	static pageNumber(value: number): number {
		if (!Number.isSafeInteger(value) || value < 1) {
			throw new TypeError('pageNumber must be a positive integer');
		}

		return value;
	}

	static pageSize(value: number): number {
		if (!Number.isSafeInteger(value) || value < 1 || value > MAXIMUM_PAGE_SIZE) {
			throw new TypeError(`pageSize must be an integer between 1 and ${String(MAXIMUM_PAGE_SIZE)}`);
		}

		return value;
	}
}

export default Pagination;
