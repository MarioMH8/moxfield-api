interface McpArguments {
	authFile?: string | undefined;
	proxy?: string | undefined;
}

const AUTH_FILE_FLAG = '--auth-file';
const PROXY_FLAG = '--proxy';

/**
 * Parses the MCP binary arguments: `--auth-file` and `--proxy`, both in
 * `--flag value` and `--flag=value` forms.
 */
class McpArgumentsParser {
	static parse(argv: readonly string[]): McpArguments {
		let authFile: string | undefined;
		let proxy: string | undefined;
		for (let index = 0; index < argv.length; index += 1) {
			const argument = argv[index] ?? '';
			if (argument === AUTH_FILE_FLAG) {
				const value = argv[index + 1];
				if (value === undefined || value.trim() === '') {
					throw new Error(`${AUTH_FILE_FLAG} needs a file path`);
				}
				authFile = value;
				index += 1;
			} else if (argument.startsWith(`${AUTH_FILE_FLAG}=`)) {
				const value = argument.slice(AUTH_FILE_FLAG.length + 1);
				if (value.trim() === '') {
					throw new Error(`${AUTH_FILE_FLAG} needs a file path`);
				}
				authFile = value;
			} else if (argument === PROXY_FLAG) {
				const value = argv[index + 1];
				if (value === undefined || value.trim() === '') {
					throw new Error(`${PROXY_FLAG} needs a URL`);
				}
				proxy = value.trim();
				index += 1;
			} else if (argument.startsWith(`${PROXY_FLAG}=`)) {
				const value = argument.slice(PROXY_FLAG.length + 1);
				if (value.trim() === '') {
					throw new Error(`${PROXY_FLAG} needs a URL`);
				}
				proxy = value.trim();
			} else {
				throw new Error(`Unknown argument: ${argument}`);
			}
		}

		return { authFile, proxy };
	}
}

export default McpArgumentsParser;
export type { McpArguments };
