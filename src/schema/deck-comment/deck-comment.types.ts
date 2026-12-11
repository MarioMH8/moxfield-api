import type { UserSummaryType } from '../user-summary/user-summary.types';

/**
 * A deck comment, as returned by the comments and comment-replies endpoints.
 *
 * Replies are comments themselves and are modelled recursively. The `replies`
 * array is optional because Moxfield only embeds it where requested: top-level
 * comments always carry it (possibly empty), replies embedded by the comments
 * endpoint omit the field, and replies fetched from the replies endpoint carry
 * an empty array.
 */
export interface DeckCommentType {
	createdAtUtc: Date;
	createdByUser: UserSummaryType;
	id: string;
	isDeleted: boolean;
	isEdited: boolean;
	isLiked: boolean;
	isModerated: boolean;
	/**
	 * `0001-01-01T00:00:00Z` for comments that have never been edited.
	 */
	lastUpdatedAtUtc: Date;
	likeCount: number;
	replies?: DeckCommentType[] | undefined;
	/**
	 * Total replies, not the length of the embedded `replies` array.
	 */
	replyCount: number;
	text: string;
}
