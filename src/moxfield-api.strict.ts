import MoxfieldApi from './api';
import type { FetcherType } from './fetcher';
import type { ResponseReader } from './reader/response-reader.type';
import StrictReader from './reader/strict.reader';

/**
 * Same API as `moxfield-api`, but every response is parsed against the zod
 * schema of its endpoint. Requires the optional `zod` peer dependency.
 */
class StrictMoxfieldApi extends MoxfieldApi {
	protected override createReader(fetcher: FetcherType): ResponseReader {
		return new StrictReader(fetcher);
	}
}

export * from './error';
export type { ResponseReader } from './reader/response-reader.type';
export type * from './schema/types';
export default StrictMoxfieldApi;
