import CardsNamedApi from './cards-named';
import CommanderApi from './commander';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import HubsApi from './hubs';
import UsersApi from './users';

class MoxfieldApi {
	readonly cardsNamed: CardsNamedApi;
	readonly commander: CommanderApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly hubs: HubsApi;
	readonly users: UsersApi;

	constructor() {
		this.cardsNamed = new CardsNamedApi();
		this.commander = new CommanderApi();
		this.deckList = new DeckListApi();
		this.deckSearch = new DeckSearchApi();
		this.hubs = new HubsApi();
		this.users = new UsersApi();
	}
}

export default MoxfieldApi;
