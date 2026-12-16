import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckBulkEditResult, deckList, deckUpdateResult, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { DeckBulkEditResultSchema, DeckListSchema, DeckUpdateResultSchema } from '../../schema';
import { VisibilitySchema } from '../../schema/visibility';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const DECK = { id: 'deck-06', publicId: 'deck-06-public', version: 1 };
const UPDATE_URL = `${BASE}/v2/decks/deck-06`;
const VISIBILITY_URL = `${BASE}/v2/decks/deck-06/visibility`;

const api = new DecksApi(new JsonReader());
const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};
const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

function requestedUrl(index: number): URL {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return new URL(request.url);
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

const VIEW_SETTINGS = {
	collectionStyle: 'arena',
	foilMode: 'animated',
	groupBy: 'type',
	ignoreAuthorOverrides: false,
	sortBy: 'name',
	useMana: true,
	usePrice: true,
	useSet: false,
	viewMode: 'table',
};

describe('DecksApi view settings', () => {
	it('saves the deck view settings with the deck headers', async () => {
		await authenticated.setViewSettings(DECK, VIEW_SETTINGS);

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/all/deck-06/view-settings`);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(request?.headers.get('x-deck-version')).toBe('1');
		expect(await request?.json()).toEqual(VIEW_SETTINGS);
	});

	it('resets the deck view settings', async () => {
		await authenticated.resetViewSettings(DECK);

		expect(requests).toHaveLength(1);
		expect(requests.at(0)?.method).toBe('DELETE');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/all/deck-06/view-settings`);
		expect(requests.at(0)?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(requests.at(0)?.headers.get('x-deck-version')).toBe('1');
	});

	it('saves and resets the viewer view settings', async () => {
		await authenticated.setMyViewSettings(DECK, VIEW_SETTINGS);
		await authenticated.resetMyViewSettings(DECK);

		expect(requests).toHaveLength(2);
		expect(requests.at(0)?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(`${BASE}/v2/decks/deck-06/view-settings`);
		expect(await requests.at(0)?.json()).toEqual(VIEW_SETTINGS);
		expect(requests.at(1)?.method).toBe('DELETE');
		expect(requestedUrl(1).href).toBe(`${BASE}/v2/decks/deck-06/view-settings`);
	});

	it('rejects missing or mistyped settings before sending the request', async () => {
		const missing = await captureError(() =>
			authenticated.setViewSettings(DECK, { ...VIEW_SETTINGS, viewMode: undefined as unknown as string })
		);
		expect(missing).toBeInstanceOf(TypeError);
		expect((missing as TypeError).message).toBe('viewSettings.viewMode must be a string');

		const boolean = await captureError(() =>
			authenticated.setMyViewSettings(DECK, { ...VIEW_SETTINGS, useMana: 'yes' as unknown as boolean })
		);
		expect(boolean).toBeInstanceOf(TypeError);
		expect((boolean as TypeError).message).toBe('viewSettings.useMana must be a boolean');

		const undefinedOptions = await captureError(() =>
			authenticated.setViewSettings(DECK, undefined as unknown as Parameters<DecksApi['setViewSettings']>[1])
		);
		expect(undefinedOptions).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError for every call without a session', async () => {
		const calls = [
			captureError(() => api.setViewSettings(DECK, VIEW_SETTINGS)),
			captureError(() => api.resetViewSettings(DECK)),
			captureError(() => api.setMyViewSettings(DECK, VIEW_SETTINGS)),
			captureError(() => api.resetMyViewSettings(DECK)),
		];

		const errors = await Promise.all(calls);
		for (const error of errors) {
			expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		}
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answers on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		await strict.setViewSettings(DECK, VIEW_SETTINGS);
		await strict.resetViewSettings(DECK);
		await strict.setMyViewSettings(DECK, VIEW_SETTINGS);
		await strict.resetMyViewSettings(DECK);

		expect(requests).toHaveLength(4);
	});
});

describe('DecksApi.update', () => {
	it('sends the deck settings with the deck headers and parses the answer', async () => {
		const deck = await authenticated.update(DECK, {
			description: 'A tuned list',
			format: 'commander',
			hubs: ['Commander', ' cEDH '],
			name: 'Tuned Deck',
			visibility: 'public',
		});

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(UPDATE_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(request?.headers.get('x-deck-version')).toBe('1');
		expect(await request?.json()).toEqual({
			areCommentsEnabled: true,
			clearCommanders: true,
			description: 'A tuned list',
			format: 'commander',
			hubs: ['Commander', 'cEDH'],
			ignoreBrackets: false,
			mainCardIdIsBackFace: false,
			name: 'Tuned Deck',
			visibility: 'public',
		});
		expect(deck.exportId).toBe('0f7b6d9a-2c4e-4b1a-9f3d-8e5c7a1b2d4f');
		expect(deck.bracket).toBe(2);
		expect(deck.mediaLinks).toEqual([]);
	});

	it('sends the optional fields only when set', async () => {
		await authenticated.update(DECK, {
			allowPrimerClone: true,
			deckFolderId: 'folder-01',
			description: '',
			format: 'modern',
			ignoreBrackets: true,
			mainCardId: 'card-01',
			mainCardIdIsBackFace: true,
			name: 'Other Deck',
			setId: 'set-01',
			userBracket: 3,
			visibility: 'unlisted',
		});

		expect(await requests.at(0)?.json()).toEqual({
			allowPrimerClone: true,
			areCommentsEnabled: true,
			clearCommanders: true,
			deckFolderId: 'folder-01',
			description: '',
			format: 'modern',
			ignoreBrackets: true,
			mainCardId: 'card-01',
			mainCardIdIsBackFace: true,
			name: 'Other Deck',
			setId: 'set-01',
			userBracket: 3,
			visibility: 'unlisted',
		});
	});

	it('rejects missing required fields and malformed optional values before sending', async () => {
		const missing = await captureError(() =>
			authenticated.update(DECK, { description: '', format: 'modern', name: ' ', visibility: 'public' })
		);
		expect(missing).toBeInstanceOf(TypeError);
		expect((missing as TypeError).message).toBe('name must not be empty');

		const bracket = await captureError(() =>
			authenticated.update(DECK, {
				description: '',
				format: 'modern',
				name: 'Deck',
				userBracket: 6,
				visibility: 'public',
			})
		);
		expect(bracket).toBeInstanceOf(RangeError);

		const hubs = await captureError(() =>
			authenticated.update(DECK, {
				description: '',
				format: 'modern',
				hubs: [' '],
				name: 'Deck',
				visibility: 'public',
			})
		);
		expect(hubs).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('rejects an undefined options object before sending the request', async () => {
		const error = await captureError(() =>
			authenticated.update(DECK, undefined as unknown as Parameters<DecksApi['update']>[1])
		);

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() =>
			api.update(DECK, { description: '', format: 'modern', name: 'Deck', visibility: 'public' })
		);

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.update() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const deck = await strict.update(DECK, {
			description: '',
			format: 'commander',
			name: 'Deck',
			visibility: 'private',
		});

		expect(DeckUpdateResultSchema.safeParse(deckUpdateResult).success).toBe(true);
		expect(DeckListSchema.safeParse(deckList).success).toBe(true);
		expect(deck.exportId).toBe('0f7b6d9a-2c4e-4b1a-9f3d-8e5c7a1b2d4f');
		expect(deck.bracket).toBe(2);
		expect(deck.mediaLinks).toEqual([]);
	});
});

describe('DecksApi.saveBoards', () => {
	const SAVE_URL = `${BASE}/v3/decks/deck-06-public/bulk-edit`;

	it('replaces the boards with the deck headers and parses the answer', async () => {
		const result = await authenticated.saveBoards(DECK, {
			boards: { mainboard: '1 Island\n', sideboard: '1 Negate\n' },
		});

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(SAVE_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(request?.headers.get('x-deck-version')).toBe('1');
		expect(await request?.json()).toEqual({
			allowMultiplePrintings: false,
			boards: { mainboard: '1 Island\n', sideboard: '1 Negate\n' },
			ignoreFlavorNames: false,
			pricingProvider: 'cardMarket',
			usePrefPrintings: true,
		});
		expect(result.isSuccessful).toBe(true);
		expect(result.boardSummary).toEqual(deckBulkEditResult.boardSummary);
		expect(result.bulkEdit).toEqual(deckBulkEditResult.bulkEdit);
		expect(result.errors).toEqual(deckBulkEditResult.errors);
		expect(result.deck?.publicId).toBe('oEWXWHM5eEGMmopExLWRCA');
	});

	it('sends the optional flags when set', async () => {
		await authenticated.saveBoards(DECK, {
			allowMultiplePrintings: true,
			boards: { mainboard: '' },
			ignoreFlavorNames: true,
			pricingProvider: 'cardkingdom',
			usePrefPrintings: false,
		});

		expect(await requests.at(0)?.json()).toEqual({
			allowMultiplePrintings: true,
			boards: { mainboard: '' },
			ignoreFlavorNames: true,
			pricingProvider: 'cardkingdom',
			usePrefPrintings: false,
		});
	});

	it('rejects malformed boards before sending the request', async () => {
		const empty = await captureError(() => authenticated.saveBoards(DECK, { boards: {} }));
		expect(empty).toBeInstanceOf(TypeError);
		expect((empty as TypeError).message).toBe('boards must contain at least one board');

		const array = await captureError(() =>
			authenticated.saveBoards(DECK, { boards: [] as unknown as Record<string, string> })
		);
		expect(array).toBeInstanceOf(TypeError);
		expect((array as TypeError).message).toBe('boards must be an object of decklist text per board');

		const text = await captureError(() =>
			authenticated.saveBoards(DECK, { boards: { mainboard: 1 as unknown as string } })
		);
		expect(text).toBeInstanceOf(TypeError);
		expect((text as TypeError).message).toBe('boards.mainboard must be a string');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.saveBoards(DECK, { boards: { mainboard: '1 Island' } }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.saveBoards() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const result = await strict.saveBoards(DECK, { boards: { mainboard: '1 Island' } });

		expect(DeckBulkEditResultSchema.safeParse(deckBulkEditResult).success).toBe(true);
		expect(result.isSuccessful).toBe(true);
	});
});

describe('DecksApi.setVisibility', () => {
	it('changes visibility with the deck headers and accepts the empty answer', async () => {
		const result = await authenticated.setVisibility(DECK, 'public');

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(VISIBILITY_URL);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(request?.headers.get('x-deck-version')).toBe('1');
		expect(await request?.json()).toEqual({ visibility: 'public' });
		expect(result).toBeUndefined();
	});

	it('rejects a blank visibility before sending the request', async () => {
		const error = await captureError(() => authenticated.setVisibility(DECK, '' as 'public'));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('visibility must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setVisibility(DECK, 'public'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setVisibility() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401', async () => {
		network.use(http.put(VISIBILITY_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => authenticated.setVisibility(DECK, 'public'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const result = await strict.setVisibility(DECK, 'unlisted');

		expect(VisibilitySchema.safeParse('unlisted').success).toBe(true);
		expect(result).toBeUndefined();
	});
});
