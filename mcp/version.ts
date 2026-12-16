import { readFileSync } from 'node:fs';

/**
 * Server identity and package version. The version is read from the package
 * manifest in both the source tree (`mcp/version.ts`) and the published layout
 * (`dist/mcp.mjs`).
 */
class McpVersion {
	static readonly NAME = 'moxfield-api-mcp';
	static readonly VERSION = McpVersion.readPackageVersion();

	private static readPackageVersion(): string {
		for (const candidate of ['../package.json', '../../package.json']) {
			try {
				const parsed: unknown = JSON.parse(readFileSync(new URL(candidate, import.meta.url), 'utf8'));
				if (typeof parsed === 'object' && parsed !== null && 'version' in parsed) {
					const version = parsed.version;
					if (typeof version === 'string' && version !== '') {
						return version;
					}
				}
			} catch {
				// try the next layout
			}
		}

		return '0.0.0';
	}
}

export default McpVersion;
