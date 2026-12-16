import type { ResponseReader } from '../../reader/response-reader.type';
import type { CardType } from '../../schemas/output/types';
import API_BASE_URL from '../base-url';

type CommanderList = 'extra-turns' | 'game-changers' | 'mass-land-denial';

class CommanderApi {
	constructor(private readonly reader: ResponseReader) {}

	/**
	 * Fetches the Commander bracket extra turn list
	 * (`GET /v1/commander/extra-turns`).
	 *
	 * Moxfield answers with a record keyed by `uniqueCardId`; this helper unwraps
	 * it and returns the cards as a plain array.
	 */
	async extraTurns(): Promise<CardType[]> {
		return this.list('extra-turns');
	}

	/**
	 * Fetches the Commander bracket game changer list
	 * (`GET /v1/commander/game-changers`).
	 *
	 * Moxfield answers with a record keyed by `uniqueCardId`; this helper unwraps
	 * it and returns the cards as a plain array.
	 */
	async gameChangers(): Promise<CardType[]> {
		return this.list('game-changers');
	}

	/**
	 * Fetches the Commander bracket mass land denial list
	 * (`GET /v1/commander/mass-land-denial`).
	 *
	 * Moxfield answers with a record keyed by `uniqueCardId`; this helper unwraps
	 * it and returns the cards as a plain array.
	 */
	async massLandDenial(): Promise<CardType[]> {
		return this.list('mass-land-denial');
	}

	private async list(list: CommanderList): Promise<CardType[]> {
		const { cards } = await this.reader.json('commanderCards', `${API_BASE_URL}/v1/commander/${list}`, {
			method: 'GET',
		});

		return Object.values(cards);
	}
}

export default CommanderApi;
