import type { MoxfieldAuthOptions } from '../src';
import MoxfieldApi from '../src';
import type { FetcherType } from '../src/fetcher';
import StrictMoxfieldApi from '../src/moxfield-api.strict';

/**
 *Credentials used by the tests that need a signed-in session.
 */
const TEST_AUTH: MoxfieldAuthOptions = { accessToken: 'token', userId: 'APbWA' };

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
	captureError,
	createApi,
	createStrictApi,
	first,
	lastRequest,
	recordRequest,
	requestAt,
	requestedUrl,
	requests,
	resetRequests,
	TEST_AUTH,
	without,
};
export type { TestApiOptions };
