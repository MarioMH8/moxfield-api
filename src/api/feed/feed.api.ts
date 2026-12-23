import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { FeedPage, NotificationFeedOptions } from '../../schemas/types';
import Input from '../input';
import Query from '../query';
import SOCIAL_API_BASE_URL from '../social-base-url';

class FeedApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 *Reads the post feed of one public deck (`GET /feeds/context/decks/{publicId}`).
	 */
	async deck(publicId: string, options: NotificationFeedOptions = {}): Promise<FeedPage> {
		const path = Input.path(publicId, 'publicId');
		const parameters = new URLSearchParams();
		if (options.limit !== undefined) {
			parameters.set('limit', String(options.limit));
		}
		Query.optional(parameters, 'action', options.action);
		Query.optional(parameters, 'timestamp', options.timestamp);
		this.reader.validateInput('feedDeck', { options, publicId });

		return this.reader.json(
			'feedDeck',
			Query.withParameters(`${SOCIAL_API_BASE_URL}/feeds/context/decks/${path}`, parameters),
			{ method: 'GET' }
		);
	}

	/**
	 *Reads the signed-in home timeline (`GET /feeds/timeline`). Requires `auth`.
	 */
	async timeline(options: NotificationFeedOptions = {}): Promise<FeedPage> {
		this.requireSession('timeline');
		const parameters = new URLSearchParams();
		if (options.limit !== undefined) {
			parameters.set('limit', String(options.limit));
		}
		Query.optional(parameters, 'action', options.action);
		Query.optional(parameters, 'timestamp', options.timestamp);
		this.reader.validateInput('feedTimeline', { options });

		return this.reader.json(
			'feedTimeline',
			Query.withParameters(`${SOCIAL_API_BASE_URL}/feeds/timeline`, parameters),
			{ method: 'GET' }
		);
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`feed.${method}() needs a session`);
		}
	}
}

export default FeedApi;
