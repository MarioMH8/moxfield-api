import { parseArgs } from 'node:util';

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_TIMEOUT_MS = 60 * 60 * 1000;

interface LoginArguments {
	browser?: string | undefined;
	fresh: boolean;
	help: boolean;
	out?: string | undefined;
	timeoutMs: number;
}

const HELP = `Usage: moxfield-api login [options]

Opens the browser installed on this machine and writes the Moxfield session to
a JSON file once you sign in and solve the Turnstile challenge. The session is a
refresh token: no password is stored.

Options:
  --out <path>      Where to write the session (default: $XDG_CONFIG_HOME/moxfield-api/auth.json)
  --browser <path>  Browser executable to drive (default: Brave, Chrome, Edge, Chromium)
  --timeout <s>     Seconds to wait for the sign-in (default: 600)
  --fresh           Ignore the session stored in the browser profile
  -h, --help        Show this help

Run it again with the same browser profile to reuse the saved session. Delete the
profile to remove every trace of it.`;

/**
 * Parses `moxfield-api login` arguments. Only the `login` command exists today,
 * so it is optional and anything else is a usage error. `--help` wins over the
 * value of every other flag.
 */
class LoginArgumentsParser {
	static parse(argv: readonly string[]): LoginArguments {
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

		const base = { browser: values.browser, fresh: values.fresh ?? false, out: values.out };
		if (values.help === true) {
			return { ...base, help: true, timeoutMs: DEFAULT_TIMEOUT_MS };
		}

		if (positionals.length > 1) {
			throw new TypeError(`unexpected arguments: ${positionals.slice(1).join(' ')}`);
		}

		const command = positionals[0];
		if (command !== undefined && command !== 'login') {
			throw new TypeError(`unknown command: ${command}; the only command is "login"`);
		}

		return { ...base, help: false, timeoutMs: this.positiveSeconds(values.timeout) };
	}

	private static positiveSeconds(value: string | undefined): number {
		if (value === undefined) {
			return DEFAULT_TIMEOUT_MS;
		}

		const seconds = Number(value);
		if (!Number.isSafeInteger(seconds) || seconds <= 0 || seconds * 1000 > MAX_TIMEOUT_MS) {
			throw new TypeError(
				`--timeout must be a positive number of seconds (at most ${String(MAX_TIMEOUT_MS / 1000)})`
			);
		}

		return seconds * 1000;
	}
}

export { DEFAULT_TIMEOUT_MS, HELP };
export default LoginArgumentsParser;
export type { LoginArguments };
