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
	it('posts the public deck id and the mapped query options', async () => {
		const result = await api.importDeck('deck-01-public', {
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			game: 'paper',
			notes: 'imported deck',
			pricingProvider: 'cardMarket',
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-deck');
		expect(url.searchParams.get('publicDeckId')).toBe('deck-01-public');
		expect(url.searchParams.get('defaultCondition')).toBe('nearMint');
		expect(url.searchParams.get('defaultLanguageId')).toBe('LD58x');
		expect(url.searchParams.get('game')).toBe('paper');
		expect(url.searchParams.get('notes')).toBe('imported deck');
		expect(url.searchParams.get('tradeBinderId')).toBe('binder-1');
		expect(url.searchParams.get('pricingProvider')).toBe('cardMarket');
		expect(url.searchParams.has('deckId')).toBe(false);
		expect(lastRequest().method).toBe('POST');
		expect(result.totalImportedCount).toBe(collectionImport.totalImportedCount);
	});

	it('omits the options that were not provided', async () => {
		await api.importDeck('deck-01-public');

		expect(requestedUrl(0).search).toBe('?publicDeckId=deck-01-public');
	});

	it('rejects a blank deck id, invalid options and a missing session', async () => {
		const errors = await Promise.all([
			captureError(() => api.importDeck(' ')),
			captureError(() => strict.importDeck('deck-01-public', { extra: true } as never)),
			captureError(() => strict.importDeck('deck-01-public', { condition: 'mintCondition' } as never)),
			captureError(() => strict.importDeck('deck-01-public', { format: 'bogus' } as never)),
			captureError(() => api.importDeck('deck-01-public', { format: 'moxfield' })),
			captureError(() => api.importDeck('deck-01-public', { quantity: 2 })),
			captureError(() => anonymous.importDeck('deck-01-public')),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(Error);
		expect(errors[4]).toBeInstanceOf(TypeError);
		expect(errors[5]).toBeInstanceOf(TypeError);
		expect(errors[6]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.importFile', () => {
	it('posts the file as multipart with the mapped query options', async () => {
		const result = await api.importFile(new Blob(['1 Sol Ring\n'], { type: 'text/plain' }), {
			cardLanguageId: 'LD58x',
			condition: 'nearMint',
			format: 'moxfield',
			game: 'paper',
			notes: 'uploaded file',
			pricingProvider: 'cardMarket',
			quantity: 2,
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-file');
		expect(url.searchParams.get('defaultCondition')).toBe('nearMint');
		expect(url.searchParams.get('defaultCardLanguageId')).toBe('LD58x');
		expect(url.searchParams.get('defaultQuantity')).toBe('2');
		expect(url.searchParams.get('format')).toBe('moxfield');
		expect(url.searchParams.get('game')).toBe('paper');
		expect(url.searchParams.get('notes')).toBe('uploaded file');
		expect(url.searchParams.get('pricingProvider')).toBe('cardMarket');
		expect(url.searchParams.get('tradeBinderId')).toBe('binder-1');
		expect(lastRequest().method).toBe('POST');
		expect(lastRequest().headers.get('content-type')).toStartWith('multipart/form-data; boundary=');
		const body = await lastRequest().text();
		expect(body).toContain('name="file"; filename="collection.txt"');
		expect(body).toContain('1 Sol Ring');
		expect(result.totalImportedCount).toBe(collectionImport.totalImportedCount);
	});

	it('keeps the file name when a File is passed and omits unset options', async () => {
		await api.importFile(new File(['1 Sol Ring\n'], 'my collection.csv', { type: 'text/csv' }));

		expect(requestedUrl(0).search).toBe('');
		expect(await lastRequest().text()).toContain('filename="my collection.csv"');
	});

	it('rejects a non-blob file, invalid options and a missing session', async () => {
		const file = new Blob(['1 Sol Ring\n']);
		const errors = await Promise.all([
			captureError(() => strict.importFile('not-a-blob' as never)),
			captureError(() => strict.importFile(file, { extra: true } as never)),
			captureError(() => strict.importFile(file, { format: 'bogus' } as never)),
			captureError(() => strict.importFile(file, { quantity: 0 })),
			captureError(() => anonymous.importFile(file)),
		]);

		expect(errors[0]).toBeInstanceOf(Error);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(Error);
		expect(errors[4]).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('CollectionApi.importProfile', () => {
	it('posts the user name and mapped options in a JSON body', async () => {
		const result = await api.importProfile('MoxfieldTester', {
			cardLanguageId: 'LD58x',
			condition: 'slightlyPlayed',
			format: 'tappedOut',
			game: 'paper',
			notes: 'profile import',
			pricingProvider: 'cardMarket',
			quantity: 2,
			tradeBinderId: 'binder-1',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/collections/import-profile');
		expect(url.search).toBe('');
		expect(lastRequest().method).toBe('POST');
		expect(lastRequest().headers.get('content-type')).toBe('application/json');
		expect(await lastRequest().json()).toEqual({
			defaultCardLanguageId: 'LD58x',
			defaultCondition: 'slightlyPlayed',
			defaultQuantity: 2,
			format: 'tappedOut',
			game: 'paper',
			notes: 'profile import',
			pricingProvider: 'cardMarket',
			tradeBinderId: 'binder-1',
			userName: 'MoxfieldTester',
		});
		expect(result.errors).toEqual([]);
	});

	it('defaults the profile source to TappedOut', async () => {
		await api.importProfile('MoxfieldTester');

		expect(await lastRequest().json()).toEqual({ format: 'tappedOut', userName: 'MoxfieldTester' });
	});

	it('rejects a blank user name, invalid options and a missing session', async () => {
		const errors = await Promise.all([
			captureError(() => api.importProfile(' ')),
			captureError(() => strict.importProfile('MoxfieldTester', { extra: true } as never)),
			captureError(() => strict.importProfile('MoxfieldTester', { format: 'bogus' } as never)),
			captureError(() => strict.importProfile('MoxfieldTester', { quantity: 0 })),
			captureError(() => api.importProfile('MoxfieldTester', { format: 'moxfield' })),
			captureError(() => anonymous.importProfile('MoxfieldTester')),
		]);

		expect(errors[0]).toBeInstanceOf(TypeError);
		expect(errors[1]).toBeInstanceOf(Error);
		expect(errors[2]).toBeInstanceOf(Error);
		expect(errors[3]).toBeInstanceOf(Error);
		expect(errors[4]).toBeInstanceOf(TypeError);
		expect(errors[5]).toBeInstanceOf(UnauthenticatedMoxfieldError);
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
