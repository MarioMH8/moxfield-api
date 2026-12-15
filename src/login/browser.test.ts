import { describe, expect, it } from 'bun:test';

import BrowserLocator from './browser';

async function rejection(run: () => Promise<unknown>): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}

	throw new Error('expected the call to reject');
}

describe('candidates', () => {
	it('prefers Brave, then Chrome, then Chromium on macOS', () => {
		expect(BrowserLocator.candidates('darwin')[0]).toContain('Brave Browser.app');

		expect(BrowserLocator.candidates('darwin').some(path => path.includes('Google Chrome'))).toBe(true);
		expect(BrowserLocator.candidates('darwin').some(path => path.endsWith('/Chromium'))).toBe(true);
	});

	it('uses the distribution paths on Linux', () => {
		expect(BrowserLocator.candidates('linux')).toContain('/usr/bin/chromium');
	});

	it('uses the Program Files paths on Windows', () => {
		expect(BrowserLocator.candidates('win32').some(path => path.endsWith('chrome.exe'))).toBe(true);
	});
});

describe('resolveBrowser', () => {
	const none = () => Promise.resolve(false);

	it('keeps an explicit executable', async () => {
		const exists = (path: string) => Promise.resolve(path === '/opt/browser');

		expect(await BrowserLocator.resolve('/opt/browser', 'darwin', exists)).toBe('/opt/browser');
	});

	it('picks the first installed candidate', async () => {
		const installed = '/usr/bin/chromium';
		const exists = (path: string) => Promise.resolve(path === installed);

		expect(await BrowserLocator.resolve(undefined, 'linux', exists)).toBe(installed);
	});

	it('rejects an explicit executable that does not exist', async () => {
		const error = await rejection(() => BrowserLocator.resolve('/nope/browser', 'darwin', none));

		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain('browser executable not found');
	});

	it('explains how to point at a browser when none is installed', async () => {
		const error = await rejection(() => BrowserLocator.resolve(undefined, 'linux', none));

		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain('pass --browser <path>');
	});
});

describe('parseDevtoolsPort', () => {
	it('reads the port from the first line of DevToolsActivePort', () => {
		expect(BrowserLocator.parseDevtoolsPort('9222\n/devtools/browser/abc')).toBe(9222);
	});

	it('ignores an empty or malformed file', () => {
		expect(BrowserLocator.parseDevtoolsPort('')).toBeUndefined();
		expect(BrowserLocator.parseDevtoolsPort('not-a-port')).toBeUndefined();
	});
});
