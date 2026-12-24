/**
 * Detects Cloudflare WAF/block pages that answer instead of the Moxfield API so
 * the transport can surface them as a dedicated error rather than an invalid
 * session.
 */
class Cloudflare {
	private static readonly BLOCK_PATTERNS = [
		/Attention Required!\s*\|\s*Cloudflare/i,
		/Sorry, you have been blocked/i,
		/Just a moment/i,
		/cdn-cgi\/challenge-platform/i,
	];

	static blockedMessage(contentType: null | string | undefined, body: string): string {
		const snippet = body.replaceAll(/\s+/g, ' ').trim().slice(0, 200);

		return `Cloudflare blocked the request (403 ${contentType ?? 'text/html'}): ${snippet}. Wait for the block to clear or configure a proxy (MOXFIELD_PROXY_URL).`;
	}

	static isBlock(status: number, contentType: null | string | undefined, body: string): boolean {
		if (status !== 403) {
			return false;
		}
		if (!(contentType ?? '').toLowerCase().includes('text/html')) {
			return false;
		}

		return this.BLOCK_PATTERNS.some(pattern => pattern.test(body));
	}
}

export default Cloudflare;
