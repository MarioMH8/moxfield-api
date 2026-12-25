import type { ResponseReader } from '../../reader/response-reader.type';
import type { TournamentDetailType, TournamentListOptions, TournamentPageType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Pagination from '../pagination';
import Query from '../query';

class TournamentsApi {
	constructor(private readonly reader: ResponseReader) {}

	private static count(value: number, label: string): number {
		if (!Number.isSafeInteger(value) || value < 0) {
			throw new TypeError(`${label} must be a non-negative integer`);
		}

		return value;
	}

	/**
	 * Reads one tournament and the decks that finished in it
	 * (`GET /tournaments/{id}`). The answer keeps the tournament metadata and
	 * adds `decks`, one entry per player with their rank, record and deck.
	 *
	 * @param id Tournament id, the `id` field returned by `list()`.
	 * @throws {TypeError} When the id is blank.
	 * @throws {MoxfieldError} `404` for an unknown tournament.
	 */
	async get(id: string): Promise<TournamentDetailType> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('tournamentsGet', { id });

		return this.reader.json('tournamentsGet', `${API_BASE_URL}/tournaments/${path}`, { method: 'GET' });
	}

	/**
	 * Lists tournaments page by page (`GET /tournaments`), optionally filtered
	 * by format, date bounds and player count. `pageNumber` is one-based and
	 * `pageSize` is capped at 100.
	 *
	 * @param options Optional filters and pagination.
	 */
	async list(options: TournamentListOptions = {}): Promise<TournamentPageType> {
		const parameters = new URLSearchParams();
		Pagination.append(parameters, options);
		Query.optional(parameters, 'format', options.format);
		Query.optional(parameters, 'minDate', options.minDate);
		Query.optional(parameters, 'maxDate', options.maxDate);
		if (options.minPlayers !== undefined) {
			parameters.set('minPlayers', String(TournamentsApi.count(options.minPlayers, 'minPlayers')));
		}
		if (options.maxPlayers !== undefined) {
			parameters.set('maxPlayers', String(TournamentsApi.count(options.maxPlayers, 'maxPlayers')));
		}
		this.reader.validateInput('tournamentsList', { options });

		return this.reader.json('tournamentsList', Query.withParameters(`${API_BASE_URL}/tournaments`, parameters), {
			method: 'GET',
		});
	}
}

export default TournamentsApi;
