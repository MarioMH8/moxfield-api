import type { RequestAuthenticator } from '../auth/auth.type';
import MoxfieldSession from '../auth/session';
import type { FetcherType } from '../fetcher';
import JsonReader from '../reader/json.reader';
import type { ResponseReader } from '../reader/response-reader.type';
import AccountApi from './account';
import CardTagsApi from './card-tags';
import CardsApi from './cards';
import CardsNamedApi from './cards-named';
import CommanderApi from './commander';
import CommentsApi from './comments';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import DecksApi from './decks';
import HubsApi from './hubs';
import type { MoxfieldApiOptions } from './moxfield-api.options';
import UsersApi from './users';

class MoxfieldApi {
	readonly account: AccountApi;
	readonly cards: CardsApi;
	readonly cardsNamed: CardsNamedApi;
	readonly commander: CommanderApi;
	readonly comments: CommentsApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly decks: DecksApi;
	readonly hubs: HubsApi;
	readonly tags: CardTagsApi;
	readonly users: UsersApi;

	constructor(options: MoxfieldApiOptions = {}) {
		const fetcher = options.fetcher ?? fetch;
		const authenticator = options.auth === undefined ? undefined : new MoxfieldSession(fetcher, options.auth);
		const reader = this.createReader(fetcher, authenticator);

		this.account = new AccountApi(reader, authenticator);
		this.cards = new CardsApi(reader);
		this.cardsNamed = new CardsNamedApi(reader);
		this.tags = new CardTagsApi(reader, authenticator);
		this.commander = new CommanderApi(reader);
		this.comments = new CommentsApi(reader, authenticator);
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

export type * from './card-tags/card-tags.options';
export type * from './cards/cards.options';
export type * from './comments/comments.options';
export type * from './deck-list/deck-list.options';
export type * from './deck-search/deck-search.options';
export type * from './decks/decks.options';
export type * from './hubs/hubs.options';
export type * from './moxfield-api.options';
export type * from './pagination.options';
export type * from './users/users.options';
export default MoxfieldApi;
