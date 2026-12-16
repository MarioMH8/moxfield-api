import type {
	CardType,
	DeckCommentType,
	DeckEdhrecType,
	DeckHistoryItemType,
	DeckListType,
	DeckPrimerType,
	DeckRemotePreviewType,
	DeckSearchItemType,
	HubItemType,
	UserProfileType,
	UserSummaryType,
	UserTopType,
} from '../../src';

interface ProjectionOptions {
	detail?: 'full' | 'summary' | undefined;
	fields?: string[] | undefined;
}

interface Page<T> {
	data: T[];
	pageNumber: number;
	pageSize: number;
	totalPages: number;
	totalResults: number;
}

class Projections {
	static pickFields(record: Record<string, unknown>, fields: readonly string[]): Record<string, unknown> {
		const picked: Record<string, unknown> = {};
		for (const field of fields) {
			if (Object.hasOwn(record, field)) {
				picked[field] = record[field];
			}
		}

		return picked;
	}

	static projectCard(card: CardType, options?: ProjectionOptions): unknown {
		return this.project(card, options, value => this.projectCardSummary(value));
	}

	static projectCardList(cards: readonly CardType[], options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return cards;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return cards.map(card => this.pickFields(card, options.fields ?? []));
		}

		return cards.map(card => this.projectCardSummary(card));
	}

	static projectCardSummary(card: CardType): unknown {
		return {
			cmc: card.cmc,
			cn: card.cn,
			color_identity: card.color_identity,
			colors: card.colors,
			edhrec_rank: card.edhrec_rank,
			id: card.id,
			legalities: card.legalities,
			mana_cost: card.mana_cost,
			name: card.name,
			oracle_text: card.oracle_text,
			prices: card.prices,
			rarity: card.rarity,
			scryfall_id: card.scryfall_id,
			set: card.set,
			set_name: card.set_name,
			type_line: card.type_line,
			uniqueCardId: card.uniqueCardId,
		};
	}

	static projectComment(comment: DeckCommentType): unknown {
		return {
			author: this.projectUserSummary(comment.createdByUser),
			createdAtUtc: comment.createdAtUtc,
			id: comment.id,
			isDeleted: comment.isDeleted,
			isEdited: comment.isEdited,
			isLiked: comment.isLiked,
			isModerated: comment.isModerated,
			lastUpdatedAtUtc: comment.lastUpdatedAtUtc,
			likeCount: comment.likeCount,
			replies: comment.replies?.map(reply => this.projectComment(reply)),
			replyCount: comment.replyCount,
			text: comment.text,
		};
	}

	static projectDeck(deck: DeckListType, options?: ProjectionOptions): unknown {
		return this.project(deck, options, value => this.projectDeckDetailSummary(value));
	}

	static projectDeckDetailSummary(deck: DeckListType): unknown {
		return {
			author: this.projectAuthor(deck.createdByUser),
			boards: this.deckBoardCounts(deck),
			bookmarkCount: deck.bookmarkCount,
			bracket: deck.bracket,
			colorIdentity: deck.colorIdentity,
			colors: deck.colors,
			commentCount: deck.commentCount,
			createdAtUtc: deck.createdAtUtc,
			format: deck.format,
			hasPrimer: deck.hasPrimer,
			id: deck.id,
			lastUpdatedAtUtc: deck.lastUpdatedAtUtc,
			likeCount: deck.likeCount,
			name: deck.name,
			publicId: deck.publicId,
			publicUrl: deck.publicUrl,
			version: deck.version,
			viewCount: deck.viewCount,
			visibility: deck.visibility,
		};
	}

	static projectDeckSearchItem(item: DeckSearchItemType): unknown {
		return {
			author: this.projectAuthor(item.createdByUser),
			bookmarkCount: item.bookmarkCount,
			bracket: item.bracket,
			colorIdentity: item.colorIdentity,
			colors: item.colors,
			commentCount: item.commentCount,
			createdAtUtc: item.createdAtUtc,
			format: item.format,
			hasPrimer: item.hasPrimer,
			hubNames: item.hubNames,
			id: item.id,
			isLegal: item.isLegal,
			lastUpdatedAtUtc: item.lastUpdatedAtUtc,
			likeCount: item.likeCount,
			mainboardCount: item.mainboardCount,
			maybeboardCount: item.maybeboardCount,
			name: item.name,
			publicId: item.publicId,
			publicUrl: item.publicUrl,
			sideboardCount: item.sideboardCount,
			viewCount: item.viewCount,
			visibility: item.visibility,
		};
	}

	static projectEdhrec(result: DeckEdhrecType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return result;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return { recs: result.recs.map(rec => this.pickFields(rec, options.fields ?? [])) };
		}

		return this.projectEdhrecSummary(result);
	}

	static projectHistoryItem(item: DeckHistoryItemType, options?: ProjectionOptions): unknown {
		return this.project(item, options, value => ({
			boardType: value.boardType,
			card: this.projectCardSummary(value.card),
			cardType: value.cardType,
			quantityDelta: value.quantityDelta,
			updatedAtUtc: value.updatedAtUtc,
		}));
	}

	static projectHubItem(item: HubItemType): unknown {
		return {
			createdAtUtc: item.createdAtUtc,
			description: item.description,
			id: item.id,
			lastUpdatedAtUtc: item.lastUpdatedAtUtc,
			name: item.name,
			showsInDeckList: item.showsInDeckList,
		};
	}

	static projectPage<T>(
		page: Page<T>,
		options: ProjectionOptions | undefined,
		projectItem: (item: T) => unknown
	): unknown {
		if (options?.detail === 'full') {
			return page;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return {
				...page,
				data: page.data.map(item => (this.isRecord(item) ? this.pickFields(item, options.fields ?? []) : item)),
			};
		}

		return {
			...page,
			data: page.data.map(item => projectItem(item)),
		};
	}

	static projectPrimer(primer: DeckPrimerType, options?: ProjectionOptions): unknown {
		return this.project(primer, options, value => this.projectPrimerSummary(value));
	}

	static projectRemotePreview(result: DeckRemotePreviewType): unknown {
		return result;
	}

	static projectUserProfile(user: UserProfileType, options?: ProjectionOptions): unknown {
		return this.project(user, options, value => this.projectUserProfileSummary(value));
	}

	static projectUserSummary(user: UserSummaryType): unknown {
		return {
			badges: user.badges,
			displayName: user.displayName,
			profileImageUrl: user.profileImageUrl,
			userName: user.userName,
		};
	}

	static projectUserTop(top: UserTopType, options?: ProjectionOptions): unknown {
		return this.project(top, options, value => this.projectUserTopSummary(value));
	}

	private static deckBoardCounts(deck: DeckListType): Record<string, number> {
		const entries = Object.entries(deck.boards);
		const counts: Record<string, number> = {};
		for (const [name, board] of entries) {
			counts[name] = board.count;
		}

		return counts;
	}

	private static isRecord(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	private static project<T extends object>(
		value: T,
		options: ProjectionOptions | undefined,
		summary: (value: T) => unknown
	): unknown {
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.isRecord(value) ? this.pickFields(value, options.fields) : value;
		}
		if (options?.detail === 'full') {
			return value;
		}

		return summary(value);
	}

	private static projectAuthor(author: { displayName?: null | string | undefined; userName: string }): {
		displayName: null | string | undefined;
		userName: string;
	} {
		return { displayName: author.displayName, userName: author.userName };
	}

	private static projectEdhrecSummary(result: DeckEdhrecType): unknown {
		return {
			recs: result.recs.map(rec => ({
				card: this.projectCardSummary(rec.card),
				score: rec.score,
				types: rec.info.types,
			})),
		};
	}

	private static projectPrimerSummary(primer: DeckPrimerType): unknown {
		return {
			content: primer.content,
			lastUpdatedAtUtc: primer.lastUpdatedAtUtc,
			lastUpdatedByUser: this.projectUserSummary(primer.lastUpdatedByUser),
		};
	}

	private static projectUserProfileSummary(user: UserProfileType): unknown {
		return {
			badges: user.badges.map(badge => ({ key: badge.key, name: badge.name })),
			collectionVisibility: user.collectionVisibility,
			deckCount: user.deckCount,
			displayName: user.displayName,
			externalSites: user.externalSites,
			followerCount: user.followerCount,
			followingCount: user.followingCount,
			preferredPronouns: user.preferredPronouns,
			profile: user.profile,
			profileImageUrl: user.profileImageUrl,
			userName: user.userName,
			userSinceUtc: user.userSinceUtc,
			wishListVisibility: user.wishListVisibility,
		};
	}

	private static projectUserTopSummary(top: UserTopType): unknown {
		return {
			spotlightUser: this.projectUserProfileSummary(top.spotlightUser),
			topFollowedUsers: top.topFollowedUsers.map(user => this.projectUserSummary(user)),
			topNewestUsers: top.topNewestUsers.map(user => this.projectUserSummary(user)),
			topViewedUsers: top.topViewedUsers.map(user => this.projectUserSummary(user)),
		};
	}
}

export default Projections;
export type { Page, ProjectionOptions };
