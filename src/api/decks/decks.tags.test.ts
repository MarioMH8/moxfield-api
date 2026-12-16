import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { cardTagNames, deckBracket, requests } from '../../../test/fixtures';
import network from '../../../test/setup';
import type { RequestAuthenticator } from '../../auth/auth.type';
import { UnauthenticatedMoxfieldError } from '../../error';
import JsonReader from '../../reader/json.reader';
import StrictReader from '../../reader/strict.reader';
import { CardTagNamesSchema, DeckBracketSchema } from '../../schema';
import DecksApi from './decks.api';

const BASE = 'https://api2.moxfield.com';
const PRIMER_URL = `${BASE}/v1/decks/GoaeQ/primer`;
const BRACKET_URL = `${BASE}/v1/decks/GoaeQ/bracket`;

const DECK_REF = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 };

const api = new DecksApi(new JsonReader());

const authenticator: RequestAuthenticator = {
	canRefresh: false,
	headers: () => Promise.resolve({ authorization: 'Bearer token', 'x-session-user': 'APbWA' }),
	refresh: () => Promise.resolve(),
};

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

function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

describe('DecksApi.setPrimer', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('writes the primer with the internal deck id', async () => {
		await authenticated.setPrimer(DECK_REF, '## Introduction\n\nPlay the commander.');

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(PRIMER_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('authorization')).toBe('Bearer token');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ content: '## Introduction\n\nPlay the commander.' });
	});

	it('keeps the primer verbatim, including an empty one', async () => {
		await authenticated.setPrimer(DECK_REF, '  line one\n');

		expect(await requests.at(0)?.json()).toEqual({ content: '  line one\n' });

		await authenticated.setPrimer(DECK_REF, '');

		expect(await requests.at(1)?.json()).toEqual({ content: '' });
	});

	it('rejects a blank deck id before sending the request', async () => {
		const error = await captureError(() => authenticated.setPrimer({ ...DECK_REF, id: '  ' }, 'intro'));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('id must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('rejects undefined content before sending the request', async () => {
		const error = await captureError(() => authenticated.setPrimer(DECK_REF, undefined as unknown as string));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('content must be a string');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setPrimer(DECK_REF, 'intro'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setPrimer() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('accepts the empty answer on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.setPrimer(DECK_REF, 'intro');

		expect(answer).toBeUndefined();
	});
});

describe('DecksApi.setBracket', () => {
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('sets the bracket with the deck headers and parses the answer', async () => {
		const answer = await authenticated.setBracket(DECK_REF, { ignoreBrackets: false, userBracket: 2 });

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(BRACKET_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ ignoreBrackets: false, userBracket: 2 });
		expect(answer.bracket).toBe(2);
		expect(answer.autoBracket).toBe(2);
		expect(answer.userBracket).toBe(2);
		expect(answer.ignoreBrackets).toBe(false);
	});

	it('sends only the explicit options', async () => {
		await authenticated.setBracket(DECK_REF, { userBracket: 3 });
		expect(await requests.at(0)?.json()).toEqual({ userBracket: 3 });

		await authenticated.setBracket(DECK_REF, { ignoreBrackets: true });
		expect(await requests.at(1)?.json()).toEqual({ ignoreBrackets: true });
	});

	it('rejects a bracket without any option', async () => {
		const error = await captureError(() => authenticated.setBracket(DECK_REF, {}));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('setBracket() needs userBracket or ignoreBrackets');
		expect(requests).toHaveLength(0);
	});

	it('rejects an out-of-range bracket before sending the request', async () => {
		const error = await captureError(() => authenticated.setBracket(DECK_REF, { userBracket: 6 }));

		expect(error).toBeInstanceOf(RangeError);
		expect((error as RangeError).message).toBe('userBracket must be an integer between 1 and 5');
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank deck id and an invalid version before sending the request', async () => {
		const idError = await captureError(() =>
			authenticated.setBracket({ ...DECK_REF, id: ' ' }, { userBracket: 2 })
		);
		expect(idError).toBeInstanceOf(TypeError);
		expect((idError as TypeError).message).toBe('id must not be empty');

		const versionError = await captureError(() =>
			authenticated.setBracket({ ...DECK_REF, version: -1 }, { userBracket: 2 })
		);
		expect(versionError).toBeInstanceOf(RangeError);
		expect((versionError as RangeError).message).toBe('version must be a non-negative integer');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setBracket(DECK_REF, { userBracket: 2 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setBracket() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError when the endpoint answers 401 without a session', async () => {
		network.use(http.put(BRACKET_URL, () => new HttpResponse('unauthorized', { status: 401 })));

		const error = await captureError(() => api.setBracket(DECK_REF, { userBracket: 2 }));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const answer = await strict.setBracket(DECK_REF, { userBracket: 2 });

		expect(answer.bracket).toBe(2);
	});
});

describe('DecksApi.setCardTags', () => {
	const TAGS_URL = `${BASE}/v2/decks/GoaeQ/cards/LGNXZ/tags`;
	const authenticated = new DecksApi(new JsonReader(fetch, authenticator), authenticator);

	it('replaces the card tags with the deck headers and parses the answer', async () => {
		const tags = await authenticated.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', '#!removal']);

		expect(requests).toHaveLength(1);
		const request = requests.at(0);
		expect(request?.method).toBe('PUT');
		expect(requestedUrl(0).href).toBe(TAGS_URL);
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-public-deck-id')).toBe('deck-01-public');
		expect(request?.headers.get('x-deck-version')).toBe('7');
		expect(await request?.json()).toEqual({ tags: ['#ramp', '#!removal'] });
		expect(tags).toEqual(cardTagNames);
	});

	it('clears the tags with an empty list', async () => {
		await authenticated.setCardTags(DECK_REF, 'LGNXZ', []);

		expect(await requests.at(0)?.json()).toEqual({ tags: [] });
	});

	it('rejects malformed tag lists before sending the request', async () => {
		const listError = await captureError(() =>
			authenticated.setCardTags(DECK_REF, 'LGNXZ', undefined as unknown as string[])
		);
		expect(listError).toBeInstanceOf(TypeError);
		expect((listError as TypeError).message).toBe('tags must be an array of non-empty strings');

		const blankError = await captureError(() => authenticated.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', ' ']));
		expect(blankError).toBeInstanceOf(TypeError);
		expect((blankError as TypeError).message).toBe('tags must be an array of non-empty strings');
		expect(requests).toHaveLength(0);
	});

	it('rejects a blank card id before sending the request', async () => {
		const error = await captureError(() => authenticated.setCardTags(DECK_REF, ' ', ['#ramp']));

		expect(error).toBeInstanceOf(TypeError);
		expect((error as TypeError).message).toBe('cardId must not be empty');
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session, without sending the request', async () => {
		const error = await captureError(() => api.setCardTags(DECK_REF, 'LGNXZ', ['#ramp']));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect((error as Error).message).toBe('decks.setCardTags() needs a session');
		expect(requests).toHaveLength(0);
	});

	it('validates the fixture on the strict entrypoint', async () => {
		const strict = new DecksApi(new StrictReader(fetch, authenticator), authenticator);

		const tags = await strict.setCardTags(DECK_REF, 'LGNXZ', ['#ramp', '#!removal']);

		expect(tags).toEqual(cardTagNames);
	});
});

describe('deck bracket schema', () => {
	it('parses the recorded bracket answer', () => {
		const result = DeckBracketSchema.safeParse(deckBracket);

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.ignoreBrackets).toBe(false);
		}
	});

	it('rejects a bracket answer without its ignore flag', () => {
		expect(DeckBracketSchema.safeParse(without(deckBracket, 'ignoreBrackets')).success).toBe(false);
	});
});

describe('card tag names schema', () => {
	it('parses the recorded tag names', () => {
		const result = CardTagNamesSchema.safeParse(cardTagNames);

		expect(result.success).toBe(true);
	});

	it('rejects a tag list with a non-string entry', () => {
		expect(CardTagNamesSchema.safeParse(['#ramp', 1]).success).toBe(false);
	});
});
