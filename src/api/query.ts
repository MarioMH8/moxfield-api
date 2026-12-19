import Input from './input';

/**
 * URL query helpers shared by the API classes, so every endpoint appends its
 * parameters with the same empty-query and optional-value rules.
 */
class Query {
	/**
	 * Adds an optional trimmed parameter, omitting it when the value is blank.
	 */
	static optional(parameters: URLSearchParams, name: string, value: string | undefined): void {
		const normalized = Input.optional(value);
		if (normalized !== undefined) {
			parameters.set(name, normalized);
		}
	}

	/**
	 * Appends the serialized query only when it has at least one parameter.
	 */
	static withParameters(url: string, parameters: URLSearchParams): string {
		const query = parameters.toString();

		return query === '' ? url : `${url}?${query}`;
	}
}

export default Query;
