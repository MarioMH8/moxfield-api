import type { MoxfieldAuthOptions, RequestAuthenticator } from '../auth/auth.type';
import MoxfieldSession from '../auth/session';
import type { FetcherType } from '../fetcher';
import JsonReader from '../reader/json.reader';
import type { ResponseReader } from '../reader/response-reader.type';
import AccountApi from './account';
import CardsNamedApi from './cards-named';
import CommanderApi from './commander';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import DecksApi from './decks';
import HubsApi from './hubs';
import UsersApi from './users';

interface MoxfieldApiOptions {
	/**
	 * Session captured from a browser sign-in. Without it every request is
	 * anonymous and the endpoints that need an account answer `401`.
	 */
	auth?: MoxfieldAuthOptions;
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
	readonly account: AccountApi;
	readonly cardsNamed: CardsNamedApi;
	readonly commander: CommanderApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly decks: DecksApi;
	readonly hubs: HubsApi;
	readonly users: UsersApi;

	constructor(options: MoxfieldApiOptions = {}) {
		const fetcher = options.fetcher ?? fetch;
		const authenticator = options.auth === undefined ? undefined : new MoxfieldSession(fetcher, options.auth);
		const reader = this.createReader(fetcher, authenticator);

		this.account = new AccountApi(reader, authenticator);
		this.cardsNamed = new CardsNamedApi(reader);
		this.commander = new CommanderApi(reader);
		this.deckList = new DeckListApi(reader);
		this.deckSearch = new DeckSearchApi(reader);
		this.decks = new DecksApi(reader, authenticator);
		this.hubs = new HubsApi(reader);
		this.users = new UsersApi(reader);
	}

	/**
	 * Builds the reader this entrypoint hands to every API class.
	 * `moxfield-api/strict` overrides it, so both entries take the same options
	 * and differ only in whether responses are validated.
	 */
	protected createReader(fetcher: FetcherType, authenticator?: RequestAuthenticator): ResponseReader {
		return new JsonReader(fetcher, authenticator);
	}
}

export default MoxfieldApi;
export type { MoxfieldApiOptions };
