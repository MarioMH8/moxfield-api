import type { FetcherType } from '../src/fetcher';
import curlFetcher from './curl-fetcher';
import createTlsFetcher from './tls-fetcher';

/**
 * Transport for the live suite: `node-tls-client` when it is installed,
 * otherwise the system curl. Set `MOXFIELD_FETCHER=curl` to force curl.
 */
export default async function createIntegrationFetcher(): Promise<FetcherType> {
	// eslint-disable-next-line node/prefer-global/process
	if (process.env['MOXFIELD_FETCHER'] === 'curl') {
		return curlFetcher;
	}

	const tlsFetcher = await createTlsFetcher();

	return tlsFetcher ?? curlFetcher;
}
