import { parseArgs } from 'node:util';

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;

interface LoginArguments {
	browser?: string | undefined;
	fresh: boolean;
	help: boolean;
	out?: string | undefined;
	timeoutMs: number;
}

function positiveSeconds(value: string | undefined): number {
	if (value === undefined) {
		return DEFAULT_TIMEOUT_MS;
	}

	const seconds = Number(value);
	if (!Number.isSafeInteger(seconds) || seconds <= 0) {
		throw new TypeError(`--timeout must be a positive number of seconds, received ${value}`);
	}

	return seconds * 1000;
}

/**
 * Parses `moxfield-api login` arguments. Only the `login` command exists today,
 * so it is optional and any other positional is a usage error.
 */
function parseLoginArguments(argv: readonly string[]): LoginArguments {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		args: [...argv],
		options: {
			browser: { type: 'string' },
			fresh: { type: 'boolean' },
			help: { short: 'h', type: 'boolean' },
			out: { type: 'string' },
			timeout: { type: 'string' },
		},
	});

	const command = positionals[0];
	if (command !== undefined && command !== 'login') {
		throw new TypeError(`unknown command: ${command}; the only command is "login"`);
	}

	return {
		browser: values.browser,
		fresh: values.fresh ?? false,
		help: values.help ?? false,
		out: values.out,
		timeoutMs: positiveSeconds(values.timeout),
	};
}

const HELP = `Usage: moxfield-api login [options]

Opens the browser installed on this machine and writes the Moxfield session to
a JSON file once you sign in and solve the Turnstile challenge. The session is a
refresh token: no password is stored.

Options:
  --out <path>      Where to write the session (default: $XDG_CONFIG_HOME/moxfield-api/auth.json)
  --browser <path>  Browser executable to drive (default: Brave, Chrome, Chromium)
  --timeout <s>     Seconds to wait for the sign-in (default: 600)
  --fresh           Ignore the session stored in the browser profile
  -h, --help        Show this help

Run it again with the same browser profile to reuse the saved session.`;

export { DEFAULT_TIMEOUT_MS, HELP, parseLoginArguments };
export type { LoginArguments };
