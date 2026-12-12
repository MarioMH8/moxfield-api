import { createZodFetcher } from 'zod-fetch';

import type { FetcherType } from '../../fetcher';
import createMoxfieldFetcher from '../../fetcher';
import type { CardType } from '../../schema';
import { CommanderCardsSchema } from '../../schema';
import API_BASE_URL from '../base-url';

type CommanderList = 'extra-turns' | 'game-changers' | 'mass-land-denial';

class CommanderApi {
	private readonly fetchWithZod: ReturnType<typeof createZodFetcher>;

	constructor(fetcher: FetcherType = fetch) {
		this.fetchWithZod = createZodFetcher(createMoxfieldFetcher(fetcher));
	}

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
		const { cards } = await this.fetchWithZod(CommanderCardsSchema, `${API_BASE_URL}/v1/commander/${list}`, {
			method: 'GET',
		});

		return Object.values(cards);
	}
}

export default CommanderApi;
