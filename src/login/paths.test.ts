import { describe, expect, it } from 'bun:test';

import { defaultAuthPath, defaultProfilePath } from './paths';

describe('defaultAuthPath', () => {
	it('uses XDG_CONFIG_HOME when it is set', () => {
		expect(defaultAuthPath({ HOME: '/home/u', XDG_CONFIG_HOME: '/cfg' })).toBe('/cfg/moxfield-api/auth.json');
	});

	it('falls back to ~/.config', () => {
		expect(defaultAuthPath({ HOME: '/home/u' })).toBe('/home/u/.config/moxfield-api/auth.json');
	});
});

describe('defaultProfilePath', () => {
	it('uses XDG_CACHE_HOME when it is set', () => {
		expect(defaultProfilePath({ HOME: '/home/u', XDG_CACHE_HOME: '/cache' })).toBe('/cache/moxfield-api/profile');
	});

	it('falls back to ~/.cache', () => {
		expect(defaultProfilePath({ HOME: '/home/u' })).toBe('/home/u/.cache/moxfield-api/profile');
	});
});
