export interface CommentDeleteOptions {
	/**
	 *Mark the comment as removed while keeping its place in the thread.
	 * Omitted, Moxfield chooses its default.
	 */
	remove?: boolean | undefined;
}
