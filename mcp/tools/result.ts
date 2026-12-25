import {
	CloudflareBlockedError,
	MoxfieldError,
	RateLimitedMoxfieldError,
	UnauthenticatedMoxfieldError,
} from '@lib/moxfield-api';
import type { CallToolResult } from '@modelcontextprotocol/server';

/**
 * MCP tool result helpers. String payloads (such as deck exports) are returned
 * verbatim; objects and arrays are serialized compactly to keep context small.
 */
class ToolResult {
	static describeError(error: unknown): string {
		if (error instanceof RateLimitedMoxfieldError) {
			const retryAfter = error.retryAfter === undefined ? '' : ` (retry after ${String(error.retryAfter)}s)`;

			return `Moxfield rate limit reached (status 429)${retryAfter}: ${this.textOf(error.message, 'rate limited')}`;
		}
		if (error instanceof UnauthenticatedMoxfieldError) {
			return `Moxfield authentication required (status 401): ${this.textOf(error.message, 'no usable session')}`;
		}
		if (error instanceof CloudflareBlockedError) {
			return `Cloudflare blocked the Moxfield request (status 403): ${this.textOf(error.message, 'wait for the block to clear or configure a proxy')}`;
		}
		if (error instanceof MoxfieldError) {
			const status = error.status === undefined ? '' : ` (status ${String(error.status)})`;

			return `Moxfield request failed${status}: ${this.textOf(error.message, 'unknown error')}`;
		}
		if (error instanceof Error) {
			return this.textOf(error.message, 'unknown error');
		}

		return String(error);
	}

	static error(error: unknown): CallToolResult {
		return { content: [{ text: this.describeError(error), type: 'text' }], isError: true };
	}

	static json(value: unknown): CallToolResult {
		let text: string;
		if (typeof value === 'string') {
			text = value;
		} else if (value === undefined) {
			text = 'ok';
		} else {
			const serialized: unknown = JSON.stringify(value);
			text = typeof serialized === 'string' ? serialized : 'null';
		}

		return { content: [{ text, type: 'text' }] };
	}

	private static textOf(value: unknown, fallback: string): string {
		return typeof value === 'string' ? value : fallback;
	}
}

export default ToolResult;
