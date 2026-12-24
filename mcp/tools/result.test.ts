import {
	CloudflareBlockedError,
	NotFoundMoxfieldError,
	RateLimitedMoxfieldError,
	UnauthenticatedMoxfieldError,
} from '@lib/moxfield-api';
import { describe, expect, it } from 'bun:test';

import ToolResult from './result';

describe('MCP tool results', () => {
	it('returns strings verbatim and serializes objects compactly', () => {
		expect(ToolResult.json('deck text')).toEqual({ content: [{ text: 'deck text', type: 'text' }] });
		expect(ToolResult.json({ id: 1 })).toEqual({ content: [{ text: '{"id":1}', type: 'text' }] });
		expect(ToolResult.json(undefined)).toEqual({ content: [{ text: 'ok', type: 'text' }] });
	});

	it('maps Moxfield errors to readable tool errors', () => {
		expect(ToolResult.describeError(new NotFoundMoxfieldError())).toContain('status 404');
		expect(ToolResult.describeError(new UnauthenticatedMoxfieldError('needs a session'))).toContain(
			'authentication required'
		);
		expect(ToolResult.describeError(new RateLimitedMoxfieldError(30))).toContain('retry after 30s');
		const blocked = ToolResult.describeError(new CloudflareBlockedError('blocked, configure MOXFIELD_PROXY_URL'));
		expect(blocked).toContain('Cloudflare blocked');
		expect(blocked).toContain('status 403');
		expect(blocked).toContain('MOXFIELD_PROXY_URL');
		expect(ToolResult.error(new Error('boom'))).toEqual({
			content: [{ text: 'boom', type: 'text' }],
			isError: true,
		});
	});
});
