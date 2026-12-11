import MoxfieldApi from './api';
import StrictReader from './reader/strict.reader';

/**
 * Same API as `moxfield-api`, but every response is parsed against the zod
 * schema of its endpoint. Requires the optional `zod` peer dependency.
 */
export default class StrictMoxfieldApi extends MoxfieldApi {
	constructor() {
		super(new StrictReader());
	}
}
export * from './error';
export type { ResponseReader } from './reader/response-reader.type';
export type * from './schema/types';
