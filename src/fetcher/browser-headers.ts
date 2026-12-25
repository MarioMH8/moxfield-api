interface BrowserHeadersOptions {
	clientVersion?: string | undefined;
	userAgent?: string | undefined;
}

/**
 * Browser-like request headers matching the active Chrome profile. The web
 * client sends `x-moxfield-version` on every request and the browser adds the
 * `Origin`/`Referer`/`Sec-Fetch`/`sec-ch-ua` family; keeping them consistent
 * with the TLS fingerprint and User-Agent avoids unnecessary bot signals.
 */
class BrowserHeaders {
	static readonly CLIENT_VERSION = '2026.12.11.2';
	static readonly USER_AGENT =
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36';

	private static readonly PREFERRED_ORDER = [
		'sec-ch-ua',
		'sec-ch-ua-mobile',
		'sec-ch-ua-platform',
		'upgrade-insecure-requests',
		'user-agent',
		'accept',
		'sec-fetch-site',
		'sec-fetch-mode',
		'sec-fetch-user',
		'sec-fetch-dest',
		'referer',
		'accept-encoding',
		'accept-language',
		'cookie',
		'authorization',
		'x-session-user',
		'x-moxfield-version',
		'content-type',
		'content-length',
		'origin',
		'connection',
	];

	static defaults(options: BrowserHeadersOptions = {}): Record<string, string> {
		const userAgent = options.userAgent ?? this.USER_AGENT;
		const major = this.chromeMajor(userAgent);

		return {
			Accept: 'application/json, text/plain, */*',
			'Accept-Language': 'en-US,en;q=0.9',
			Origin: 'https://moxfield.com',
			Referer: 'https://moxfield.com/',
			'sec-ch-ua': `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not_A Brand";v="24"`,
			'sec-ch-ua-mobile': '?0',
			'sec-ch-ua-platform': '"macOS"',
			'Sec-Fetch-Dest': 'empty',
			'Sec-Fetch-Mode': 'cors',
			'Sec-Fetch-Site': 'same-site',
			'User-Agent': userAgent,
			'x-moxfield-version': options.clientVersion ?? this.CLIENT_VERSION,
		};
	}

	/**
	 * Case-insensitive merge where later sources replace earlier keys while
	 * keeping the original key casing of the winner.
	 */
	static merge(...sources: (Record<string, string | undefined> | undefined)[]): Record<string, string> {
		const merged = new Map<string, [string, string]>();
		for (const source of sources) {
			if (source === undefined) {
				continue;
			}
			for (const [key, raw] of Object.entries(source)) {
				const lower = key.toLowerCase();
				if (raw === undefined) {
					merged.delete(lower);
				} else {
					merged.set(lower, [key, raw]);
				}
			}
		}

		return Object.fromEntries(merged.values());
	}

	/**
	 * Stable Chrome-like header order for `node-tls-client`; headers not in the
	 * preferred list keep their original relative order at the end.
	 */
	static order(headers: Headers | Record<string, string>): string[] {
		const names = headers instanceof Headers ? headers.keys().toArray() : Object.keys(headers);
		const available = new Set(names.map(name => name.toLowerCase()));
		const ordered: string[] = [];
		const used = new Set<string>();
		for (const name of this.PREFERRED_ORDER) {
			if (!available.has(name)) {
				continue;
			}
			ordered.push(name);
			used.add(name);
		}
		for (const name of names) {
			const lower = name.toLowerCase();
			if (!used.has(lower)) {
				ordered.push(lower);
				used.add(lower);
			}
		}

		return ordered;
	}

	private static chromeMajor(userAgent: string): string {
		return /Chrome\/(?<major>\d+)/.exec(userAgent)?.groups?.['major'] ?? '150';
	}
}

export default BrowserHeaders;
export type { BrowserHeadersOptions };
