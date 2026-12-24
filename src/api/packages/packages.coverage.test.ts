import { packageList, packages } from '@test/fixtures';
import { captureError, createStrictApi, requestedUrl, requests, TEST_AUTH, without } from '@test/support';
import { describe, expect, it } from 'bun:test';

import { PackageListSchema, PackageSchema, PackageSearchSchema } from '../../schemas/output';

const api = createStrictApi({ auth: TEST_AUTH }).packages;

describe('packages coverage on the strict entrypoint', () => {
	it('validates public and account searches', async () => {
		const page = await api.search('sfw');
		expect(requestedUrl(0).pathname).toBe('/v1/packages/search-sfw');
		expect(page.data[0]?.name).toBe(packages.data[0]?.name);
		expect(page.data[0]?.createdAtUtc).toBeInstanceOf(Date);

		const personal = await api.search('personal', { pageNumber: 1, pageSize: 2 });
		expect(requestedUrl(1).pathname).toBe('/v1/packages/personal/search');
		expect(personal.data).toHaveLength(packages.data.length);
	});

	it('validates the package dashboard on strict', async () => {
		expect(await api.list()).toEqual(packageList);
		expect(requestedUrl(0).pathname).toBe('/v1/packages');
	});

	it('rejects invalid options before sending', async () => {
		expect(await captureError(() => api.search('swf' as never))).toBeInstanceOf(Error);
		expect(await captureError(() => api.search('sfw', { pageNumber: 0 }))).toBeInstanceOf(Error);
		expect(requests).toHaveLength(0);
	});
});

describe('package schemas and fixtures', () => {
	it('parses the recorded package fixtures', () => {
		expect(PackageSchema.safeParse(packages.data[0]).success).toBe(true);
		expect(PackageSearchSchema.safeParse(packages).success).toBe(true);
		expect(PackageListSchema.safeParse(packageList).success).toBe(true);
	});

	it('rejects missing fields and unknown fields', () => {
		expect(PackageSchema.safeParse(without(packages.data[0], 'publicId')).success).toBe(false);
		expect(PackageSchema.safeParse({ ...packages.data[0], extra: true }).success).toBe(false);
		expect(PackageListSchema.safeParse(without(packageList, 'owned')).success).toBe(false);
	});
});
