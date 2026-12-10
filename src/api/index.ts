import CardsNamedApi from './cards-named';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import UsersApi from './users';

class MoxfieldApi {
	readonly cardsNamed: CardsNamedApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly users: UsersApi;

	constructor() {
		this.cardsNamed = new CardsNamedApi();
		this.deckList = new DeckListApi();
		this.deckSearch = new DeckSearchApi();
		this.users = new UsersApi();
	}
}

export default MoxfieldApi;
