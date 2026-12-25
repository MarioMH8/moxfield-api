import type { ResponseReader } from '../../reader/response-reader.type';
import type { CardType, SetType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';

class SetsApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Reads one set and the cards it contains (`GET /sets/{code}`). `code` is the
	 * set code (`abbreviation`), for example `lea`; a blank code is rejected before
	 * sending and the value is encoded once.
	 *
	 * The answer keeps the set metadata in `set` and its cards in `cards`. The
	 * cards are full card payloads, the same shape `cards.byId()` returns.
	 *
	 * @param code Set code (`abbreviation`), for example `lea`.
	 * @throws {TypeError} When the set code is blank.
	 * @throws {MoxfieldError} `404` for an unknown set code.
	 */
	async get(code: string): Promise<{ cards: CardType[]; set: SetType }> {
		const path = Input.path(code, 'code');
		this.reader.validateInput('setsGet', { code });

		return this.reader.json('setsGet', `${API_BASE_URL}/sets/${path}`, { method: 'GET' });
	}

	/**
	 * Lists every set Moxfield knows (`GET /sets`), newest catalogue included.
	 * The answer is the whole array, not a page; each entry carries the set code
	 * (`abbreviation`), name, type, card count and release date, among the rest of
	 * the set metadata.
	 */
	async list(): Promise<SetType[]> {
		return this.reader.json('setsList', `${API_BASE_URL}/sets`, { method: 'GET' });
	}

	/**
	 * Lists the sets Moxfield has scheduled but not released yet
	 * (`GET /sets/upcoming`). Each entry has the same `SetType` shape as
	 * `list()`, with `releasedAt` carrying the announced date.
	 */
	async upcoming(): Promise<SetType[]> {
		return this.reader.json('setsUpcoming', `${API_BASE_URL}/sets/upcoming`, { method: 'GET' });
	}
}

export default SetsApi;
