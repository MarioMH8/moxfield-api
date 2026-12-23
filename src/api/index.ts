import type { RequestAuthenticator } from '../auth/auth.type';
import MoxfieldSession from '../auth/session';
import type { FetcherType } from '../fetcher';
import type { MoxfieldApiOptions } from '../moxfield-api.options';
import JsonReader from '../reader/json.reader';
import type { ResponseReader } from '../reader/response-reader.type';
import AccountApi from './account';
import CardTagsApi from './card-tags';
import CardsApi from './cards';
import CardsNamedApi from './cards-named';
import CollectionApi from './collection';
import CommanderApi from './commander';
import CommentsApi from './comments';
import DeckListApi from './deck-list';
import DeckSearchApi from './deck-search';
import DecksApi from './decks';
import FeedApi from './feed';
import HubsApi from './hubs';
import NotificationsApi from './notifications';
import PostsApi from './posts';
import SetsApi from './sets';
import TradeBindersApi from './trade-binders';
import UsersApi from './users';
import WishlistApi from './wishlist';

class MoxfieldApi {
	readonly account: AccountApi;
	readonly cards: CardsApi;
	readonly cardsNamed: CardsNamedApi;
	readonly collection: CollectionApi;
	readonly commander: CommanderApi;
	readonly comments: CommentsApi;
	readonly deckList: DeckListApi;
	readonly deckSearch: DeckSearchApi;
	readonly decks: DecksApi;
	readonly feed: FeedApi;
	readonly hubs: HubsApi;
	readonly notifications: NotificationsApi;
	readonly posts: PostsApi;
	readonly sets: SetsApi;
	readonly tags: CardTagsApi;
	readonly tradeBinders: TradeBindersApi;
	readonly users: UsersApi;
	readonly wishlist: WishlistApi;

	constructor(options: MoxfieldApiOptions = {}) {
		const fetcher = options.fetcher ?? fetch;
		const authenticator = options.auth === undefined ? undefined : new MoxfieldSession(fetcher, options.auth);
		const reader = this.createReader(fetcher, authenticator);

		this.account = new AccountApi(reader, authenticator);
		this.cards = new CardsApi(reader);
		this.cardsNamed = new CardsNamedApi(reader);
		this.collection = new CollectionApi(reader, authenticator);
		this.tags = new CardTagsApi(reader, authenticator);
		this.commander = new CommanderApi(reader);
		this.comments = new CommentsApi(reader, authenticator);
		this.deckList = new DeckListApi(reader);
		this.deckSearch = new DeckSearchApi(reader);
		this.decks = new DecksApi(reader, authenticator);
		this.feed = new FeedApi(reader, authenticator);
		this.hubs = new HubsApi(reader);
		this.notifications = new NotificationsApi(reader, authenticator);
		this.posts = new PostsApi(reader, authenticator);
		this.sets = new SetsApi(reader);
		this.tradeBinders = new TradeBindersApi(reader, authenticator);
		this.users = new UsersApi(reader, authenticator);
		this.wishlist = new WishlistApi(reader, authenticator);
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

export type { MoxfieldApiOptions } from '../moxfield-api.options';
export default MoxfieldApi;
