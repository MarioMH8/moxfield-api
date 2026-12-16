import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { deckList, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { DeckListSchema } from '../../schema';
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
		expect(deck.id).toBe('GoaeQ');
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

		expect(DeckListSchema.safeParse(deckList).success).toBe(true);
		expect(deck.id).toBe('GoaeQ');
	});
});

describe('DecksApi.setVisibility', () => {
	it('changes visibility with the deck headers and parses the answer', async () => {
		const deck = await authenticated.setVisibility(DECK, 'public');

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(VISIBILITY_URL);
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-06-public');
		expect(request?.headers.get('x-deck-version')).toBe('1');
		expect(await request?.json()).toEqual({ visibility: 'public' });
		expect(deck.publicId).toBe('oEWXWHM5eEGMmopExLWRCA');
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

		const deck = await strict.setVisibility(DECK, 'unlisted');

		expect(VisibilitySchema.safeParse('unlisted').success).toBe(true);
		expect(deck.id).toBe('GoaeQ');
	});
});
