import MoxfieldApi from './api';
import type { RequestAuthenticator } from './auth/auth.type';
import type { FetcherType } from './fetcher';
import type { ResponseReader } from './reader/response-reader.type';
import StrictReader from './reader/strict.reader';

/**
 * Same API as `moxfield-api`, but every response is parsed against the zod
 * schema of its endpoint. Requires the optional `zod` peer dependency.
 */
class StrictMoxfieldApi extends MoxfieldApi {
	protected override createReader(fetcher: FetcherType, authenticator?: RequestAuthenticator): ResponseReader {
		return new StrictReader(fetcher, authenticator);
	}
}

export type * from './api';
export type { MoxfieldAuthOptions, RequestAuthenticator } from './auth/auth.type';
export * from './error';
export type { ResponseReader } from './reader/response-reader.type';
export type * from './schemas/output/types';
export default StrictMoxfieldApi;
