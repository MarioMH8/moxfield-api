import type {
	AccountContextType,
	AccountWishListType,
	AnonymousStartupType,
	BookmarkType,
	CardEditionType,
	CardType,
	CollectionItemType,
	CollectionSearchType,
	CuratedDeckDecksPageType,
	CuratedDeckDetailType,
	CuratedDeckEntryType,
	CuratedDeckListPageType,
	CuratedDeckSummaryType,
	DeckCommentType,
	DeckEdhrecType,
	DeckFolderType,
	DeckHistoryItemType,
	DeckListType,
	DeckOverviewType,
	DeckPrimerType,
	DeckRemotePreviewType,
	DeckSearchItemType,
	DeckSummaryType,
	HubItemType,
	PackageListType,
	PersonalDeckType,
	PreferredPrintingPageType,
	PreferredPrintingType,
	PublicCollectionSearchType,
	SetType,
	TournamentDetailType,
	TournamentPageType,
	TournamentType,
	TradeBinderSearchType,
	TradeBinderType,
	UserProfileType,
	UserSummaryType,
	UserTopType,
} from '@lib/moxfield-api';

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

	static projectAccountContext(context: AccountContextType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return this.redactAccountContext(context);
		}

		return this.project(this.redactAccountContext(context), options, () =>
			this.projectAccountContextSummary(context)
		);
	}

	static projectAnonymousStartup(startup: AnonymousStartupType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return startup;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.pickFields(startup, options.fields);
		}

		return {
			allLists: Object.fromEntries(
				Object.entries(startup.allLists).map(([key, value]) => [key, Object.keys(value).length])
			),
			commanderBrackets: {
				gameChangerCategoriesCount: Object.keys(startup.commanderBrackets.gameChangerCategories).length,
				rulesVersion: startup.commanderBrackets.rulesVersion,
			},
		};
	}

	static projectBookmark(bookmark: BookmarkType): unknown {
		return this.projectBookmarkSummary(bookmark);
	}

	static projectCard(card: CardType, options?: ProjectionOptions): unknown {
		return this.project(card, options, value => this.projectCardSummary(value));
	}

	static projectCardEdition(edition: CardEditionType, options?: ProjectionOptions): unknown {
		return this.project(edition, options, value => ({
			abbreviation: value.abbreviation,
			border_color: value.border_color,
			cardId: value.cardId,
			cn: value.cn,
			hasEtched: value.hasEtched,
			hasFoil: value.hasFoil,
			hasGlossy: value.hasGlossy,
			hasNonFoil: value.hasNonFoil,
			imageCardId: value.imageCardId,
			name: value.name,
			promo_types: value.promo_types,
			rarity: value.rarity,
			releasedAt: value.releasedAt,
			uniqueCardId: value.uniqueCardId,
		}));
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

	static projectCollectionItem(item: CollectionItemType): unknown {
		return {
			card: this.projectCardSummary(item.card),
			condition: item.condition,
			createdAtUtc: item.createdAtUtc,
			deck: item.deck,
			finish: item.finish,
			game: item.game,
			id: item.id,
			isAlter: item.isAlter,
			isFoil: item.isFoil,
			isPrefPrinting: item.isPrefPrinting,
			isProxy: item.isProxy,
			language: item.language,
			lastUpdatedAtUtc: item.lastUpdatedAtUtc,
			notes: item.notes,
			purchasePrice: item.purchasePrice,
			quantity: item.quantity,
			rarity: item.rarity,
			tradeBinder: item.tradeBinder,
		};
	}

	static projectCollectionPage(page: CollectionSearchType, options?: ProjectionOptions): unknown {
		return this.projectPage(page, options, item => this.projectCollectionItem(item));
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

	static projectCuratedDeckDecksPage(page: CuratedDeckDecksPageType, options?: ProjectionOptions): unknown {
		return this.projectPage(page, options, entry => this.projectCuratedDeckEntry(entry));
	}

	static projectCuratedDeckDetail(detail: CuratedDeckDetailType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return detail;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.pickFields(detail, options.fields);
		}

		return {
			...this.projectCuratedDeckSummary(detail),
			decks: this.projectCuratedDeckDecksPage(detail.decks, {}),
			hashtags: detail.hashtags,
		};
	}

	static projectCuratedDeckEntry(entry: CuratedDeckEntryType): unknown {
		return {
			createdAtUtc: entry.createdAtUtc,
			deck: this.projectDeckSearchItem(entry.deck),
			folder: entry.folder,
		};
	}

	static projectCuratedDeckListPage(page: CuratedDeckListPageType, options?: ProjectionOptions): unknown {
		return this.projectPage(page, options, entry => this.projectCuratedDeckSummary(entry));
	}

	static projectCuratedDeckSummary(list: CuratedDeckDetailType | CuratedDeckSummaryType): Record<string, unknown> {
		return {
			createdAtUtc: list.createdAtUtc,
			createdByUser: this.projectAuthor(list.createdByUser),
			deckCount: list.deckCount,
			description: list.description,
			id: list.id,
			likeCount: list.likeCount,
			name: list.name,
			visibility: list.visibility,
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

	static projectDeckOverview(overview: DeckOverviewType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return overview;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return {
				...overview,
				decks: overview.decks.map(deck => this.pickFields(deck, options.fields ?? [])),
			};
		}

		return {
			decks: overview.decks.map(deck => this.projectDeckSummary(deck)),
			pinnedDeckIds: overview.pinnedDeckIds,
		};
	}

	static projectDeckSearchItem(item: DeckSearchItemType): unknown {
		return this.deckSearchItemSummary(item);
	}

	static projectDeckSummary(item: DeckSummaryType): unknown {
		return {
			...this.deckSearchItemSummary(item),
			folder: item.folder,
			isPinned: item.isPinned,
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

	static projectFolder(folder: DeckFolderType): unknown {
		return this.projectFolderSummary(folder);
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

	static projectPackageList(list: PackageListType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return list;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.pickFields(list, options.fields);
		}

		return {
			liked: list.liked.map(item => this.projectDeckSearchItem(item)),
			owned: list.owned.map(item => this.projectDeckSearchItem(item)),
			pinnedPackageIds: list.pinnedPackageIds,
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

	static projectPersonalDeckItem(item: PersonalDeckType): unknown {
		return {
			...this.deckSearchItemSummary(item),
			folder: item.folder,
		};
	}

	static projectPreferredPrinting(printing: PreferredPrintingType, options?: ProjectionOptions): unknown {
		return this.project(printing, options, value => this.projectPreferredPrintingSummary(value));
	}

	static projectPreferredPrintingsPage(page: PreferredPrintingPageType, options?: ProjectionOptions): unknown {
		return this.projectPage(page, options, item => this.projectPreferredPrintingSummary(item));
	}

	static projectPrimer(primer: DeckPrimerType, options?: ProjectionOptions): unknown {
		return this.project(primer, options, value => this.projectPrimerSummary(value));
	}

	static projectPublicCollectionPage(page: PublicCollectionSearchType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return page;
		}

		return {
			...(this.projectPage(page, options, item => this.projectCollectionItem(item)) as Record<string, unknown>),
			user: {
				badges: page.user['badges'],
				displayName: page.user['displayName'],
				profileImageUrl: page.user['profileImageUrl'],
				userName: page.user['userName'],
			},
		};
	}

	static projectRemotePreview(result: DeckRemotePreviewType): unknown {
		return result;
	}

	static projectSet(set: SetType, options?: ProjectionOptions): unknown {
		return this.project(set, options, value => this.projectSetSummary(value));
	}

	static projectSetList(sets: readonly SetType[], options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return sets;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return sets.map(set => this.pickFields(set, options.fields ?? []));
		}

		return sets.map(set => this.projectSetSummary(set));
	}

	static projectSetSummary(set: SetType): unknown {
		return {
			abbreviation: set.abbreviation,
			cardCount: set.cardCount,
			id: set.id,
			isDigital: set.isDigital,
			isFoilOnly: set.isFoilOnly,
			name: set.name,
			releasedAt: set.releasedAt,
			setType: set.setType,
		};
	}

	static projectTournament(tournament: TournamentType, options?: ProjectionOptions): unknown {
		return this.project(tournament, options, value => this.projectTournamentSummary(value));
	}

	static projectTournamentDetail(tournament: TournamentDetailType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return tournament;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.pickFields(tournament, options.fields);
		}

		return {
			...this.projectTournamentSummary(tournament),
			decks: tournament.decks.map(participant => ({
				deck:
					participant.deck === undefined || participant.deck === null
						? participant.deck
						: this.projectDeckSearchItem(participant.deck),
				draws: participant.draws,
				losses: participant.losses,
				playerName: participant.playerName,
				rank: participant.rank,
				wins: participant.wins,
			})),
		};
	}

	static projectTournamentPage(page: TournamentPageType, options?: ProjectionOptions): unknown {
		return this.projectPage(page, options, value => this.projectTournamentSummary(value));
	}

	static projectTournamentSummary(tournament: TournamentType): Record<string, unknown> {
		return {
			createdAtUtc: tournament.createdAtUtc,
			format: tournament.format,
			id: tournament.id,
			lastUpdatedAtUtc: tournament.lastUpdatedAtUtc,
			mtgoTournamentType: tournament.mtgoTournamentType,
			name: tournament.name,
			playerCount: tournament.playerCount,
			source: tournament.source,
			tournamentSourceUrl: tournament.tournamentSourceUrl,
			when: tournament.when,
		};
	}

	static projectTradeBinder(binder: TradeBinderType, options?: ProjectionOptions): unknown {
		return this.project(binder, options, value => ({
			createdBy: value.createdBy,
			description: value.description,
			id: value.id,
			name: value.name,
			publicId: value.publicId,
			visibility: value.visibility,
		}));
	}

	static projectTradeBinderSearch(page: TradeBinderSearchType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return page;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.projectPage(page, options, item => item);
		}

		return {
			...(this.projectPage(page, options, item => this.projectCollectionItem(item)) as Record<string, unknown>),
			tradeBinder: this.projectTradeBinder(page.tradeBinder),
		};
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

	static projectWishlist(wishlist: AccountWishListType, options?: ProjectionOptions): unknown {
		if (options?.detail === 'full') {
			return wishlist;
		}
		if (options?.fields !== undefined && options.fields.length > 0) {
			return this.pickFields(wishlist, options.fields);
		}

		return {
			deck: this.projectDeck(wishlist.deck as unknown as DeckListType),
			viewerInfo: wishlist.viewerInfo,
		};
	}

	private static deckBoardCounts(deck: DeckListType): Record<string, number> {
		const entries = Object.entries(deck.boards);
		const counts: Record<string, number> = {};
		for (const [name, board] of entries) {
			counts[name] = board.count;
		}

		return counts;
	}

	private static deckSearchItemSummary(item: DeckSearchItemType): Record<string, unknown> {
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

	private static projectAccountContextSummary(context: AccountContextType): unknown {
		const refresh = context.refresh;

		return {
			allLists: Object.fromEntries(
				Object.entries(context.allLists).map(([key, value]) => [key, Object.keys(value).length])
			),
			collectionVisibility: refresh.collectionVisibility,
			emailAddress: refresh.email_address,
			expiration: refresh.expiration,
			followersCount: Object.values(context.follows.followers ?? {}).filter(Boolean).length,
			followingCount: Object.values(context.follows.following ?? {}).filter(Boolean).length,
			mutedCount: context.muted.length,
			permissions: refresh.permissions,
			preferences: refresh.preferences,
			userName: refresh.user_name,
			wishListDeckId: context.wishList.deck.id,
		};
	}

	private static projectAuthor(author: { displayName?: null | string | undefined; userName: string }): {
		displayName: null | string | undefined;
		userName: string;
	} {
		return { displayName: author.displayName, userName: author.userName };
	}

	private static projectBookmarkSummary(bookmark: BookmarkType): unknown {
		return {
			author: this.projectAuthor(bookmark.createdByUser),
			createdAtUtc: bookmark.createdAtUtc,
			deckCount: bookmark.deckCount,
			description: bookmark.description,
			id: bookmark.id,
			lastUpdatedAtUtc: bookmark.lastUpdatedAtUtc,
			likeCount: bookmark.likeCount,
			name: bookmark.name,
			visibility: bookmark.visibility,
		};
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

	private static projectFolderSummary(folder: DeckFolderType): unknown {
		return {
			createdAtUtc: folder.createdAtUtc,
			id: folder.id,
			lastUpdatedAtUtc: folder.lastUpdatedAtUtc,
			name: folder.name,
		};
	}

	private static projectPreferredPrintingSummary(printing: PreferredPrintingType): unknown {
		return {
			card: this.projectCardSummary(printing.card),
			cardId: printing.cardId,
			createdAtUtc: printing.createdAtUtc,
			finish: printing.finish,
			lastUpdatedAtUtc: printing.lastUpdatedAtUtc,
			uniqueCardId: printing.uniqueCardId,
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

	private static redactAccountContext(context: AccountContextType): Record<string, unknown> {
		const refresh = Object.fromEntries(
			Object.entries(context.refresh).filter(
				([key]) => key !== 'access_token' && key !== 'refresh_token' && key !== 'nolt_token'
			)
		);

		return { ...context, refresh };
	}
}

export default Projections;
export type { Page, ProjectionOptions };
