import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type {
	FeedPage,
	LikeCountType,
	NotificationFeedOptions,
	PostCreateOptions,
	SocialPost,
} from '../../schemas/types';
import Input from '../input';
import Query from '../query';
import SOCIAL_API_BASE_URL from '../social-base-url';

const REACTION_CONTRACTS = {
	like: 'postsLike',
	repost: 'postsRepost',
	unlike: 'postsUnlike',
	unrepost: 'postsUnrepost',
} as const;

class PostsApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 *Creates a post (`POST /posts`). Requires `auth`.
	 */
	async create(options: PostCreateOptions): Promise<SocialPost> {
		this.requireSession('create');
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
		this.reader.validateInput('postsCreate', { options });

		return this.reader.json('postsCreate', `${SOCIAL_API_BASE_URL}/posts`, { body: form, method: 'POST' });
	}

	/**
	 *Deletes one post (`DELETE /posts/{id}`). Requires `auth`.
	 */
	async delete(id: string): Promise<void> {
		this.requireSession('delete');
		const path = Input.path(id, 'id');
		this.reader.validateInput('postsDelete', { id });
		await this.reader.empty('postsDelete', `${SOCIAL_API_BASE_URL}/posts/${path}`, { method: 'DELETE' });
	}

	/**
	 *Reads one post (`GET /posts/{id}`).
	 */
	async get(id: string): Promise<SocialPost> {
		const path = Input.path(id, 'id');
		this.reader.validateInput('postsGet', { id });

		return this.reader.json('postsGet', `${SOCIAL_API_BASE_URL}/posts/${path}`, { method: 'GET' });
	}

	/**
	 *Likes one post (`POST /posts/{id}/like`). Requires `auth`.
	 */
	async like(id: string): Promise<LikeCountType> {
		return this.react('like', id);
	}

	/**
	 *Reads link preview metadata (`POST /posts/meta-data`).
	 */
	async metadata(url: string): Promise<unknown> {
		const parsed = Input.required(url, 'url');
		this.reader.validateInput('postsMetadata', { url });

		return this.reader.json('postsMetadata', `${SOCIAL_API_BASE_URL}/posts/meta-data`, {
			body: JSON.stringify({ url: parsed }),
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 *Reads the replies of one post (`GET /posts/{id}/replies`).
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

	/**
	 *Reposts one post (`POST /posts/{id}/repost`). Requires `auth`.
	 */
	async repost(id: string): Promise<LikeCountType> {
		return this.react('repost', id);
	}

	/**
	 *Removes a like (`POST /posts/{id}/unlike`). Requires `auth`.
	 */
	async unlike(id: string): Promise<LikeCountType> {
		return this.react('unlike', id);
	}

	/**
	 *Removes a repost (`POST /posts/{id}/unrepost`). Requires `auth`.
	 */
	async unrepost(id: string): Promise<LikeCountType> {
		return this.react('unrepost', id);
	}

	private async react(action: 'like' | 'repost' | 'unlike' | 'unrepost', id: string): Promise<LikeCountType> {
		this.requireSession(action);
		const path = Input.path(id, 'id');
		const contract = REACTION_CONTRACTS[action];
		this.reader.validateInput(contract, { id });

		return this.reader.json(contract, `${SOCIAL_API_BASE_URL}/posts/${path}/${action}`, { method: 'POST' });
	}

	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`posts.${method}() needs a session`);
		}
	}
}

export default PostsApi;
