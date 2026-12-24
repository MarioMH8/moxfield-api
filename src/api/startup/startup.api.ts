import type { ResponseReader } from '../../reader/response-reader.type';
import type { AnonymousStartupType } from '../../schemas/types';
import API_BASE_URL from '../base-url';

class StartupApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Reads the public bootstrap payload (`GET /v1/startup/anonymous`): the
	 * Commander card lists (`gameChangers`, `extraTurns`, `massLandDenial` and
	 * `tutors`, each a map from `uniqueCardId` to `true`) and the bracket rules
	 * (`rulesVersion` and `gameChangerCategories`). Needs no session.
	 */
	async anonymous(): Promise<AnonymousStartupType> {
		return this.reader.json('startupAnonymous', `${API_BASE_URL}/v1/startup/anonymous`, { method: 'GET' });
	}
}

export default StartupApi;
