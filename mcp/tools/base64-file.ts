import { Buffer } from 'node:buffer';

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/**
 * Decodes the base64 file payload MCP tools accept for multipart uploads into
 * a `File`, rejecting content that is not valid base64 before any request.
 */
class Base64File {
	static decode(contentBase64: string, filename: string, type = 'text/plain'): File {
		const normalized = contentBase64.replaceAll(/\s+/g, '');
		if (normalized.length % 4 !== 0 || !BASE64_PATTERN.test(normalized)) {
			throw new TypeError('contentBase64 must be a valid base64 encoded file');
		}

		return new File([Buffer.from(normalized, 'base64')], filename, { type });
	}
}

export default Base64File;
