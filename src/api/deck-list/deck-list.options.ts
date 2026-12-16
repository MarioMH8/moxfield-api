import type { BoardTypeType } from '../../schemas/output/types';
import type { PaginationOptions } from '../pagination.options';

type DeckExportFormat = 'full' | 'mtga' | 'mtgo' | 'plaintext';

type DeckCommentsSortDirection = 'ascending' | 'descending';

interface DeckCommentsOptions extends PaginationOptions {
	/**
	 * How many replies each comment carries inline.
	 */
	replyCount?: number | undefined;
	sortDirection?: DeckCommentsSortDirection | undefined;
}

type DeckCommentRepliesOptions = PaginationOptions;

interface DeckHistoryOptions extends PaginationOptions {
	/**
	 * Restrict the history to a single board, for example `mainboard`.
	 */
	boardFilter?: BoardTypeType | undefined;
}

export type {
	DeckCommentRepliesOptions,
	DeckCommentsOptions,
	DeckCommentsSortDirection,
	DeckExportFormat,
	DeckHistoryOptions,
};
