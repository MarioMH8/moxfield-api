import type { ResponseReader } from '../../reader/response-reader.type';
import type { SetType } from '../../schemas/types';
import API_BASE_URL from '../base-url';

class SetsApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Lists every set Moxfield knows (`GET /sets`), newest catalogue included.
	 * The answer is the whole array, not a page; each entry carries the set code
	 * (`abbreviation`), name, type, card count and release date, among the rest of
	 * the set metadata.
	 */
	async list(): Promise<SetType[]> {
		return this.reader.json('setsList', `${API_BASE_URL}/sets`, { method: 'GET' });
	}
}

export default SetsApi;
