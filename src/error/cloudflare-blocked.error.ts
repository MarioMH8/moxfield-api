import MoxfieldError from './moxfield.error';

const DEFAULT_MESSAGE =
	'Cloudflare blocked the request (403 text/html). Wait for the block to clear or configure a proxy (MOXFIELD_PROXY_URL).';

/**
 * Cloudflare answered with its WAF/block HTML page instead of the Moxfield API.
 * This is not an authentication failure: the session may be valid and the
 * source IP/request pattern is what got blocked.
 */
export default class CloudflareBlockedError extends MoxfieldError {
	constructor(
		message: string = DEFAULT_MESSAGE,
		readonly ray?: string | undefined
	) {
		super(403, message);
		this.name = 'CloudflareBlockedError';
	}
}
