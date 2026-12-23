import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { FeedPage, NotificationFeedOptions, PostCreateOptions, SocialPost } from '../../schemas/types';
import Input from '../input';
import Query from '../query';
import SOCIAL_API_BASE_URL from '../social-base-url';

class PostsApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Creates a post (`POST /posts`) as multipart form data. Requires `auth`.
	 */
	async create(options: PostCreateOptions): Promise<SocialPost> {
		this.requireSession('create');
		this.reader.validateInput('postsCreate', { options });
		const form = new FormData();
		form.append('text', Input.required(options.text, 'text'));
		const mentions = options.mentions ?? [];
		for (const mention of mentions) {
			form.append('mentions', mention);
		}
		const attachmentKeys = options.attachmentKeys ?? [];
		for (const key of attachmentKeys) {
			form.append('attachmentKeys', key);
		}
		if (options.parentPostId !== undefined) {
			form.append('parentPostId', Input.required(options.parentPostId, 'parentPostId'));
		}
		if (options.context !== undefined) {
			form.append('context', options.context);
		}
		if (options.contextId !== undefined) {
			form.append('contextId', options.contextId);
		}

		return this.reader.json('postsCreate', `${SOCIAL_API_BASE_URL}/posts`, { body: form, method: 'POST' });
	}

	/**
	 * Reads one post (`GET /posts/{id}`).
	 */
	async get(id: string): Promise<SocialPost> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('postsGet', { id });

		return this.reader.json('postsGet', `${SOCIAL_API_BASE_URL}/posts/${path}`, { method: 'GET' });
	}

	/**
	 * Reads the replies of one post (`GET /posts/{id}/replies`).
	 */
	async replies(id: string, options: NotificationFeedOptions = {}): Promise<FeedPage> {
		const path = Input.path(id, 'id');
		const parameters = new URLSearchParams();
		if (options.limit !== undefined) {
			parameters.set('limit', String(options.limit));
		}
		Query.optional(parameters, 'action', options.action);
		Query.optional(parameters, 'timestamp', options.timestamp);
		this.reader.validateInput('postsReplies', { id, options });

		return this.reader.json(
			'postsReplies',
			Query.withParameters(`${SOCIAL_API_BASE_URL}/posts/${path}/replies`, parameters),
			{ method: 'GET' }
		);
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`posts.${method}() needs a session`);
		}
	}
}

export default PostsApi;
