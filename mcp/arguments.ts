interface McpArguments {
	authFile?: string | undefined;
}

const AUTH_FILE_FLAG = '--auth-file';

/**
 * Parses the MCP binary arguments. The only supported flag is `--auth-file`,
 * in both `--auth-file path` and `--auth-file=path` forms.
 */
class McpArgumentsParser {
	static parse(argv: readonly string[]): McpArguments {
		let authFile: string | undefined;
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
			} else {
				throw new Error(`Unknown argument: ${argument}`);
			}
		}

		return { authFile };
	}
}

export default McpArgumentsParser;
export type { McpArguments };
