import type { ResponseReader } from '../../reader/response-reader.type';
import type { CardType } from '../../schemas/types';
import API_BASE_URL from '../base-url';

class CardsNamedApi {
	constructor(private readonly reader: ResponseReader) {}

	async findByName(q: string, count = 10): Promise<{ cards: CardType[] }> {
		const parameters = new URLSearchParams({ count: String(count), q });
		this.reader.validateInput('cardsNamedFindByName', { count, q });

		return this.reader.json('cardsNamedFindByName', `${API_BASE_URL}/v3/cards/named?${parameters}`, {
			method: 'GET',
		});
	}

	async findFirstByName(q: string): Promise<CardType | undefined> {
		const result = await this.findByName(q, 1);

		return result.cards.at(0);
	}
}

export default CardsNamedApi;
