import type { MoxfieldAuthOptions } from '../src';
import MoxfieldApi from '../src';
import API_BASE_URL from '../src/api/base-url';
import type { FetcherType } from '../src/fetcher';
import StrictMoxfieldApi from '../src/moxfield-api.strict';

/**
 *Base URL of the Moxfield API, shared with the source.
 */
const BASE = API_BASE_URL;
/**
 *User id of the signed-in test account.
 */
const USER_ID = 'APbWA';
/**
 *Credentials used by the tests that need a signed-in session.
 */
const TEST_AUTH: MoxfieldAuthOptions = { accessToken: 'token', userId: USER_ID };
/**
 *Public id of the recorded fixture deck.
 */
const PUBLIC_ID = 'oEWXWHM5eEGMmopExLWRCA';
/**
 *Comment id of the recorded fixture comment.
 */
const COMMENT_ID = 'rKGXb';
/**
 *Deck reference used by the card and tag mutations.
 */
const DECK_REF = { id: 'GoaeQ', publicId: 'deck-01-public', version: 7 };
/**
 *URL of the authenticated startup endpoint.
 */
const STARTUP_URL = `${BASE}/v1/startup/authenticated`;
/**
 *URL of the token refresh endpoint.
 */
const REFRESH_URL = `${BASE}/v1/account/token/refresh`;
/**
 *URL of the deck folder collection.
 */
const FOLDERS_URL = `${BASE}/v1/deck-folders`;

interface TestApiOptions {
	auth?: MoxfieldAuthOptions;
	fetcher?: FetcherType;
}

/**
 *Builds the public default entrypoint for a test.
 */
function createApi(options: TestApiOptions = {}): MoxfieldApi {
	return new MoxfieldApi(options);
}

/**
 *Builds the public strict entrypoint for a test.
 */
function createStrictApi(options: TestApiOptions = {}): StrictMoxfieldApi {
	return new StrictMoxfieldApi(options);
}

/**
 *Requests answered by the MSW handlers, in call order.
 */
const requests: Request[] = [];

/**
 *Last request the handlers answered.
 */
function lastRequest(): Request {
	const request = requests.at(-1);
	if (request === undefined) {
		throw new TypeError('expected a recorded request');
	}

	return request;
}

/**
 *Clears the request log. `test/setup.ts` calls it after every test.
 */
function resetRequests(): void {
	requests.length = 0;
}

function recordRequest(request: Request): void {
	requests.push(request);
}

function requestAt(index: number): Request {
	const request = requests.at(index);
	if (request === undefined) {
		throw new TypeError(`expected a recorded request at index ${String(index)}`);
	}

	return request;
}

function requestedUrl(index: number): URL {
	return new URL(requestAt(index).url);
}

function first<T>(values: T[]): T {
	const value = values.at(0);
	if (value === undefined) {
		throw new TypeError('expected a fixture value');
	}

	return value;
}

async function captureError(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to throw');
}

function without(value: Record<string, unknown> | undefined, key: string): Record<string, unknown> {
	if (value === undefined) {
		throw new TypeError(`expected an object with a ${key} property`);
	}

	return Object.fromEntries(Object.entries(value).filter(([property]) => property !== key));
}

export {
	BASE,
	captureError,
	COMMENT_ID,
	createApi,
	createStrictApi,
	DECK_REF,
	first,
	FOLDERS_URL,
	lastRequest,
	PUBLIC_ID,
	recordRequest,
	REFRESH_URL,
	requestAt,
	requestedUrl,
	requests,
	resetRequests,
	STARTUP_URL,
	TEST_AUTH,
	USER_ID,
	without,
};
export type { TestApiOptions };
