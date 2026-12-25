/**
 * Normalization and validation shared by the API classes. A blank identifier
 * would silently reach a URL that cannot answer, and a blank required body
 * field would create an object Moxfield cannot name or validate.
 */
class Input {
	/**
	 * Optional text that Moxfield reads after trimming: an empty or blank value
	 * is omitted instead of sent as a parameter or field.
	 */
	static optional(value: string | undefined): string | undefined {
		const trimmed = value?.trim();

		return trimmed === undefined || trimmed === '' ? undefined : trimmed;
	}

	/**
	 * A path identifier trimmed and encoded once, so it cannot alter the route.
	 */
	static path(value: string, label: string): string {
		return encodeURIComponent(this.required(value, label));
	}

	/**
	 * A required text value, trimmed and rejected when empty.
	 */
	static required(value: string, label: string): string {
		const trimmed = value.trim();
		if (trimmed === '') {
			throw new TypeError(`${label} must not be empty`);
		}

		return trimmed;
	}
}

export default Input;
