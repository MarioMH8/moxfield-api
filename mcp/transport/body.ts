/**
 * Serializes a fetch `BodyInit` into the string or binary body the TLS
 * transport accepts. Multipart `FormData` keeps its boundary through a browser
 * `Response`, exactly like the global `fetch` serializes it.
 */
class RequestBodySerializer {
	static async serialize(
		body: RequestInit['body'],
		headers: Headers
	): Promise<{ body?: string | Uint8Array | undefined }> {
		if (body === undefined || body === null) {
			return {};
		}
		if (typeof body === 'string') {
			return { body };
		}
		if (body instanceof FormData) {
			const response = new Response(body);
			const contentType = response.headers.get('content-type');
			if (contentType !== null) {
				headers.set('Content-Type', contentType);
			}

			return { body: new Uint8Array(await response.arrayBuffer()) };
		}
		if (body instanceof URLSearchParams) {
			headers.set('Content-Type', 'application/x-www-form-urlencoded;charset=UTF-8');

			return { body: body.toString() };
		}
		if (body instanceof Blob) {
			if (body.type !== '') {
				headers.set('Content-Type', body.type);
			}

			return { body: new Uint8Array(await body.arrayBuffer()) };
		}
		if (body instanceof ArrayBuffer) {
			return { body: new Uint8Array(body) };
		}
		if (ArrayBuffer.isView(body)) {
			return { body: new Uint8Array(body.buffer, body.byteOffset, body.byteLength) };
		}

		throw new TypeError('Unsupported request body for the MCP transport');
	}
}

export default RequestBodySerializer;
