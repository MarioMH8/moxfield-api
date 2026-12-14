import { describe, expect, it } from 'bun:test';

import { defaultAuthPath, defaultProfilePath } from './paths';

describe('defaultAuthPath', () => {
	it('uses XDG_CONFIG_HOME when it is set', () => {
		expect(defaultAuthPath({ HOME: '/home/u', XDG_CONFIG_HOME: '/cfg' })).toBe('/cfg/moxfield-api/auth.json');
	});

	it('falls back to ~/.config', () => {
		expect(defaultAuthPath({ HOME: '/home/u' })).toBe('/home/u/.config/moxfield-api/auth.json');
	});

	it('uses APPDATA on Windows', () => {
		expect(defaultAuthPath({ APPDATA: String.raw`C:\Users\u\AppData\Roaming` }, 'win32')).toBe(
			String.raw`C:\Users\u\AppData\Roaming\moxfield-api\auth.json`
		);
	});
});

describe('defaultProfilePath', () => {
	it('uses XDG_CACHE_HOME when it is set', () => {
		expect(defaultProfilePath({ HOME: '/home/u', XDG_CACHE_HOME: '/cache' })).toBe('/cache/moxfield-api/profile');
	});

	it('falls back to ~/.cache', () => {
		expect(defaultProfilePath({ HOME: '/home/u' })).toBe('/home/u/.cache/moxfield-api/profile');
	});

	it('uses LOCALAPPDATA on Windows', () => {
		expect(defaultProfilePath({ LOCALAPPDATA: String.raw`C:\Users\u\AppData\Local` }, 'win32')).toBe(
			String.raw`C:\Users\u\AppData\Local\moxfield-api\profile`
		);
	});
});
