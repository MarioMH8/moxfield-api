import { tradeBinders, tradeBinderSearch } from '@test/fixtures';
import {
	BASE,
	captureError,
	createApi,
	createStrictApi,
	requestedUrl,
	requests,
	TEST_AUTH,
	without,
} from '@test/support';
import { describe, expect, it } from 'bun:test';

import { UnauthenticatedMoxfieldError } from '../../error';
import type { TradeBinderSearchType, TradeBinderType } from '../../schemas/output';
import { TradeBinderSchema, TradeBinderSearchSchema } from '../../schemas/output';

const BINDERS_URL = `${BASE}/v1/trade-binders`;

const api = createApi({ auth: TEST_AUTH }).tradeBinders;
const anonymous = createApi().tradeBinders;

describe('TradeBindersApi.list', () => {
	it('reads every binder of the account', async () => {
		const binders: TradeBinderType[] = await api.list();

		expect(requestedUrl(0).href).toBe(BINDERS_URL);
		expect(binders).toHaveLength(2);
		expect(binders[0]?.name).toBe('Trade binder');
		expect(binders[0]?.publicId).toBe('binder-1-public');
		expect(binders[1]?.visibility).toBe('unlisted');
		expect(binders[1]?.description).toBeNull();
	});

	it('sends the session headers', async () => {
		await api.list();

		expect(requests.at(0)?.headers.get('authorization')).toBe('Bearer token');
		expect(requests.at(0)?.headers.get('x-session-user')).toBe('APbWA');
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.list());

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('TradeBindersApi.get', () => {
	it('builds the expected URL and parses the binder page', async () => {
		const page: TradeBinderSearchType = await api.get('binder-1-public', {
			condition: 'nearMint',
			pageNumber: 1,
			pageSize: 25,
			q: 't:creature',
		});

		const url = requestedUrl(0);
		expect(url.pathname).toBe('/v1/trade-binders/binder-1-public/search');
		expect(url.searchParams.get('q')).toBe('t:creature');
		expect(url.searchParams.get('condition')).toBe('nearMint');
		expect(url.searchParams.get('pageSize')).toBe('25');
		expect(page.tradeBinder.name).toBe('Trade binder');
		expect(page.data).toHaveLength(2);
		expect(page.totalResults).toBe(2);
	});

	it('does not send the filters that were not provided', async () => {
		await api.get('binder-1-public');

		expect(requestedUrl(0).href).toBe(`${BINDERS_URL}/binder-1-public/search`);
	});

	it('encodes the public id once and rejects a blank one', async () => {
		await api.get('a/b');

		expect(requestedUrl(0).pathname).toBe('/v1/trade-binders/a%2Fb/search');

		const error = await captureError(() => api.get(' '));

		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(1);
	});

	it('rejects a non-object options value and unknown strict options before sending', async () => {
		const error = await captureError(() => api.get('binder-1-public', JSON.parse('null') as never));
		expect(error).toBeInstanceOf(TypeError);
		expect(requests).toHaveLength(0);

		const strict = createStrictApi({ auth: TEST_AUTH }).tradeBinders;
		const strictError = await captureError(() => strict.get('binder-1-public', { extra: true } as never));
		expect(strictError).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});

	it('throws UnauthenticatedMoxfieldError without a session', async () => {
		const error = await captureError(() => anonymous.get('binder-1-public'));

		expect(error).toBeInstanceOf(UnauthenticatedMoxfieldError);
		expect(requests).toHaveLength(0);
	});
});

describe('trade binder schemas', () => {
	it('parses the recorded fixtures', () => {
		expect(TradeBinderSchema.safeParse(tradeBinders[0]).success).toBe(true);
		expect(TradeBinderSearchSchema.safeParse(tradeBinderSearch).success).toBe(true);
	});

	it('rejects a binder or a page missing a required field', () => {
		expect(TradeBinderSchema.safeParse(without(tradeBinders[0], 'publicId')).success).toBe(false);
		expect(TradeBinderSearchSchema.safeParse(without(tradeBinderSearch, 'tradeBinder')).success).toBe(false);
	});

	it('rejects a visibility Moxfield does not use', () => {
		expect(TradeBinderSchema.safeParse({ ...tradeBinders[0], visibility: 'hidden' }).success).toBe(false);
	});
});
