import { collectionDownloadText, collectionImport } from '@test/fixtures';
import network from '@test/setup';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	lastRequest,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';
import { http, HttpResponse } from 'msw';

import { MoxfieldError, UnauthenticatedMoxfieldError } from '../../error';
import { CollectionImportTypeSchema } from '../../schemas/output';

const api = createApi({ auth: TEST_AUTH }).collection;
const strict = createStrictApi({ auth: TEST_AUTH }).collection;
const anonymous = createApi().collection;

describe('CollectionApi.importDeck', () => {
	it('posts the deck id and the shared query options and parses the result', async () => {
		const result = await api.importDeck('deck-01', {
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			pricingProvider: 'cardMarket',
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-deck');
		expect(url.searchParams.get('deckId')).toBe('deck-01');
		expect(url.searchParams.get('condition')).toBe('nearMint');
		expect(url.searchParams.get('cardLanguageId')).toBe('LD58x');
		expect(url.searchParams.get('tradeBinderId')).toBe('binder-1');
		expect(url.searchParams.get('pricingProvider')).toBe('cardMarket');
		expect(lastRequest().method).toBe('POST');
		expect(result.totalImportedCount).toBe(collectionImport.totalImportedCount);
	});

	it('omits the options that were not provided', async () => {
		await api.importDeck('deck-01');

		expect(requestedUrl(0).search).toBe('?deckId=deck-01');
	});

	it('rejects a blank deck id, invalid options and a missing session', async () => {
		const errors = await Promise.all([
			captureError(() => api.importDeck(' ')),
			captureError(() => strict.importDeck('deck-01', { extra: true } as never)),
			captureError(() => strict.importDeck('deck-01', { condition: 'mintCondition' } as never)),
			captureError(() => anonymous.importDeck('deck-01')),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.importFile', () => {
	it('posts the file as multipart with the default filename and shared options', async () => {
		const result = await api.importFile(new Blob(['1 Sol Ring\n'], { type: 'text/plain' }), {
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-file');
		expect(url.searchParams.get('condition')).toBe('nearMint');
		expect(url.searchParams.get('cardLanguageId')).toBe('LD58x');
		expect(url.searchParams.get('tradeBinderId')).toBe('binder-1');
		expect(lastRequest().method).toBe('POST');
		expect(lastRequest().headers.get('content-type')).toStartWith('multipart/form-data; boundary=');
		const body = await lastRequest().text();
		expect(body).toContain('name="file"; filename="collection.txt"');
		expect(body).toContain('1 Sol Ring');
		expect(result.totalImportedCount).toBe(collectionImport.totalImportedCount);
	});

	it('keeps the file name when a File is passed', async () => {
		await api.importFile(new File(['1 Sol Ring\n'], 'my collection.csv', { type: 'text/csv' }));

		expect(requestedUrl(0).search).toBe('');
		expect(await lastRequest().text()).toContain('filename="my collection.csv"');
	});

	it('rejects a non-blob file on strict and a missing session', async () => {
		const file = new Blob(['1 Sol Ring\n']);
		const errors = await Promise.all([
			captureError(() => strict.importFile('not-a-blob' as never)),
			captureError(() => strict.importFile(file, { extra: true } as never)),
			captureError(() => anonymous.importFile(file)),
		]);

		expect(errors[0]).toBeInstanceOf(Error);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.importProfile', () => {
	it('posts the user name and the shared query options', async () => {
		const result = await api.importProfile('MoxfieldTester', {
			condition: 'slightlyPlayed',
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-profile');
		expect(url.searchParams.get('userName')).toBe('MoxfieldTester');
		expect(url.searchParams.get('condition')).toBe('slightlyPlayed');
		expect(url.searchParams.get('tradeBinderId')).toBe('binder-1');
		expect(lastRequest().method).toBe('POST');
		expect(result.errors).toEqual([]);
	});

	it('rejects a blank user name, invalid options and a missing session', async () => {
		const errors = await Promise.all([
			captureError(() => api.importProfile(' ')),
			captureError(() => strict.importProfile('MoxfieldTester', { extra: true } as never)),
			captureError(() => anonymous.importProfile('MoxfieldTester')),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.download', () => {
	it('requests a download token and downloads the collection text from api.moxfield.com', async () => {
		const body = await api.download();

		expect(body).toBe(collectionDownloadText);
		expect(requestedUrl(0).href).toBe(`${BASE}/v1/account/token/download`);
		expect(requests.at(0)?.method).toBe('POST');
		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
		expect(requestedUrl(1).origin).toBe('https://api.moxfield.com');
		expect(requestedUrl(1).pathname).toBe('/v1/collections/download');
		expect(requestedUrl(1).searchParams.get('sortColumn')).toBe('cardName');
		expect(requestedUrl(1).searchParams.get('sortDirection')).toBe('ascending');
		expect(requestedUrl(1).searchParams.get('access_token')).toBe('download-token');
	});

	it('rejects an HTML answer instead of returning it as collection data', async () => {
		network.use(
			http.get(
				'https://api.moxfield.com/v1/collections/download',
				() =>
					new HttpResponse('<!doctype html>', {
						headers: { 'content-type': 'text/html; charset=utf-8' },
						status: 200,
					})
			)
		);

		const error = await captureError(() => api.download());

		expect(error).toBeInstanceOf(MoxfieldError);
		expect((error as Error).message).toContain('unexpected content-type');
	});

	it('requires a session', async () => {
		expect(await captureError(() => anonymous.download())).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('collection import fixture and schema', () => {
	it('parses the fixture and rejects a missing field', () => {
		expect(CollectionImportTypeSchema.safeParse(collectionImport).success).toBe(true);
		expect(CollectionImportTypeSchema.safeParse(without(collectionImport, 'totalImportedCount')).success).toBe(
			false
		);
	});
});
