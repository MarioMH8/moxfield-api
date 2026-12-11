import JsonReader from '../reader/json.reader';
import type { ResponseReader } from '../reader/response-reader.type';
import CardsNamedApi from './cards-named';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import UsersApi from './users';

class MoxfieldApi {
	readonly cardsNamed: CardsNamedApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly users: UsersApi;

	constructor(reader: ResponseReader = new JsonReader()) {
		this.cardsNamed = new CardsNamedApi(reader);
		this.deckList = new DeckListApi(reader);
		this.deckSearch = new DeckSearchApi(reader);
		this.users = new UsersApi(reader);
	}
}

export default MoxfieldApi;
