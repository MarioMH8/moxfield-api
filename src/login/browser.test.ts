import { describe, expect, it } from 'bun:test';

import { candidates, parseDevtoolsPort, resolveBrowser } from './browser';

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
		expect(candidates('darwin')[0]).toContain('Brave Browser.app');

		expect(candidates('darwin').some(path => path.includes('Google Chrome'))).toBe(true);
		expect(candidates('darwin').some(path => path.endsWith('/Chromium'))).toBe(true);
	});

	it('uses the distribution paths on Linux', () => {
		expect(candidates('linux')).toContain('/usr/bin/chromium');
	});

	it('uses the Program Files paths on Windows', () => {
		expect(candidates('win32').some(path => path.endsWith('chrome.exe'))).toBe(true);
	});
});

describe('resolveBrowser', () => {
	it('keeps an explicit executable that exists', async () => {
		expect(await resolveBrowser('/bin/sh', 'darwin')).toBe('/bin/sh');
	});

	it('rejects an explicit executable that does not exist', async () => {
		const error = await rejection(() => resolveBrowser('/nope/browser', 'darwin'));

		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain('browser executable not found');
	});

	it('explains how to point at a browser when none is installed', async () => {
		const error = await rejection(() => resolveBrowser(undefined, 'linux'));

		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain('pass --browser <path>');
	});
});

describe('parseDevtoolsPort', () => {
	it('reads the port from the first line of DevToolsActivePort', () => {
		expect(parseDevtoolsPort('9222\n/devtools/browser/abc')).toBe(9222);
	});

	it('ignores an empty or malformed file', () => {
		expect(parseDevtoolsPort('')).toBeUndefined();
		expect(parseDevtoolsPort('not-a-port')).toBeUndefined();
	});
});
