import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import type { ResponseReader } from '../../reader/response-reader.type';
import type { CommentDeleteOptions, DeckCommentType, LikeCountType } from '../../schemas/types';
import API_BASE_URL from '../base-url';
import Input from '../input';
import Query from '../query';

class CommentsApi {
	constructor(
		private readonly reader: ResponseReader,
		private readonly session?: RequestAuthenticator
	) {}

	/**
	 * Deletes one comment (`DELETE /v1/comments/{commentId}`). `options.remove`
	 * travels as the `remove` query parameter when the caller sets it. Moxfield
	 * answers without a body, so read the comments again to see the thread.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async delete(commentId: string, options: CommentDeleteOptions = {}): Promise<void> {
		this.requireSession('delete');

		const parameters = new URLSearchParams();
		if (options.remove !== undefined) {
			parameters.set('remove', String(options.remove));
		}
		const url = Query.withParameters(
			`${API_BASE_URL}/v1/comments/${Input.path(commentId, 'commentId')}`,
			parameters
		);

		this.reader.validateInput('commentsDelete', { commentId, options });
		await this.reader.empty('commentsDelete', url, { method: 'DELETE' });
	}

	/**
	 * Edits the text of one comment (`PUT /v1/comments/{commentId}`). The new
	 * text is trimmed and required; Moxfield answers without a body, so read the
	 * comments again to see it.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async edit(commentId: string, text: string): Promise<void> {
		this.requireSession('edit');
		const path = Input.path(commentId, 'commentId');
		const body = JSON.stringify({ text: Input.required(text, 'text') });
		this.reader.validateInput('commentsEdit', { commentId, text });

		await this.reader.empty('commentsEdit', `${API_BASE_URL}/v1/comments/${path}`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'PUT',
		});
	}

	/**
	 * Likes one comment (`POST /v1/comments/{commentId}/like`). The answer is
	 * the new total of likes.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async like(commentId: string): Promise<LikeCountType> {
		this.requireSession('like');
		const path = Input.path(commentId, 'commentId');
		this.reader.validateInput('commentsLike', { commentId });

		return this.reader.json('commentsLike', `${API_BASE_URL}/v1/comments/${path}/like`, { method: 'POST' });
	}

	/**
	 * Replies to one comment (`POST /v1/comments/{commentId}/replies`). The
	 * text is trimmed and required; the answer is the new reply comment.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async reply(commentId: string, text: string): Promise<DeckCommentType> {
		this.requireSession('reply');
		const path = Input.path(commentId, 'commentId');
		const body = JSON.stringify({ text: Input.required(text, 'text') });
		this.reader.validateInput('commentsReply', { commentId, text });

		return this.reader.json('commentsReply', `${API_BASE_URL}/v1/comments/${path}/replies`, {
			body,
			headers: { 'Content-Type': 'application/json' },
			method: 'POST',
		});
	}

	/**
	 * Removes the like from one comment (`POST /v1/comments/{commentId}/unlike`).
	 * The answer is the new total of likes.
	 *
	 * Requires `auth`: without a session this throws
	 * `UnauthenticatedMoxfieldError` before sending the request.
	 */
	async unlike(commentId: string): Promise<LikeCountType> {
		this.requireSession('unlike');
		const path = Input.path(commentId, 'commentId');
		this.reader.validateInput('commentsUnlike', { commentId });

		return this.reader.json('commentsUnlike', `${API_BASE_URL}/v1/comments/${path}/unlike`, { method: 'POST' });
	}

	/**
	 * The session every comment mutation needs. A missing one fails here,
	 * before any request, instead of turning into an anonymous call that
	 * Moxfield answers with `401`.
	 */
	private requireSession(method: string): void {
		if (this.session === undefined) {
			throw new UnauthenticatedMoxfieldError(`comments.${method}() needs a session`);
		}
	}
}

export default CommentsApi;
