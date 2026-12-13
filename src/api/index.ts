import type { FetcherType } from '../fetcher';
import CardsNamedApi from './cards-named';
import CommanderApi from './commander';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import HubsApi from './hubs';
import UsersApi from './users';

interface MoxfieldApiOptions {
	/**
	 * Base transport used for every request. Defaults to the global `fetch`.
	 *
	 * Provide a transport that passes Cloudflare (for example a `node-tls-client`
	 * session or a curl subprocess) when the library runs outside a browser,
	 * where the default `fetch` is rejected with `403 text/html`.
	 */
	fetcher?: FetcherType;
}

class MoxfieldApi {
	readonly cardsNamed: CardsNamedApi;
	readonly commander: CommanderApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly hubs: HubsApi;
	readonly users: UsersApi;

	constructor(options: MoxfieldApiOptions = {}) {
		const fetcher = options.fetcher ?? fetch;

		this.cardsNamed = new CardsNamedApi(fetcher);
		this.commander = new CommanderApi(fetcher);
		this.deckList = new DeckListApi(fetcher);
		this.deckSearch = new DeckSearchApi(fetcher);
		this.hubs = new HubsApi(fetcher);
		this.users = new UsersApi(fetcher);
	}
}

export default MoxfieldApi;
export type { MoxfieldApiOptions };
