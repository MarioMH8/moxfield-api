type FetcherType = typeof fetch;

/**
 * Optional validation for text endpoints: accepted response content types
 * (after stripping parameters) and the expected URL host.
 */
interface TextResponseOptions {
	contentTypes?: readonly string[];
	host?: string;
}

export type { FetcherType, TextResponseOptions };
