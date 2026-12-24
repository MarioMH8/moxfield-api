import type MoxfieldApi from '@lib/moxfield-api';
import type { McpServer } from '@modelcontextprotocol/server';

import AuthDeckCardTools from './auth-deck-cards';
import AuthDeckLifecycleTools from './auth-deck-lifecycle';
import AuthDeckOrgTools from './auth-deck-org';
import AuthReadTools from './auth-read';
import AuthSocialTools from './auth-social';
import CardTools from './cards';
import CollectionTools from './collection';
import CollectionImportTools from './collection-import';
import CollectionWriteTools from './collection-write';
import CuratedListTools from './curated-lists';
import DeckSearchTools from './deck-search';
import DeckPublicTools from './decks-public';
import HubTools from './hubs';
import LookupPublicTools from './lookup-public';
import PackageTools from './packages';
import ProfileWriteTools from './profile-writes';
import SetTools from './sets';
import StartupTools from './startup';
import TournamentTools from './tournaments';
import TradeBindersTools from './trade-binders';
import WishlistTools from './wishlist';

interface ToolRegistrar {
	register(server: McpServer, api: MoxfieldApi, hasAuth: boolean): void;
}

/**
 * Registers every MCP tool domain on the server.
 */
class McpTools {
	private static readonly registrars: ToolRegistrar[] = [
		DeckPublicTools,
		DeckSearchTools,
		HubTools,
		LookupPublicTools,
		PackageTools,
		SetTools,
		StartupTools,
		TournamentTools,
		AuthReadTools,
		AuthDeckLifecycleTools,
		AuthDeckCardTools,
		AuthDeckOrgTools,
		AuthSocialTools,
		ProfileWriteTools,
		CardTools,
		CollectionTools,
		CollectionImportTools,
		CollectionWriteTools,
		CuratedListTools,
		WishlistTools,
		TradeBindersTools,
	];

	static register(server: McpServer, api: MoxfieldApi, hasAuth = false): void {
		for (const registrar of this.registrars) {
			registrar.register(server, api, hasAuth);
		}
	}
}

export default McpTools;
