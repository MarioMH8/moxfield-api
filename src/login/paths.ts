import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

type PathEnvironment = Record<string, string | undefined>;

function home(environment: PathEnvironment): string {
	return environment['HOME'] ?? homedir();
}

/**
 * Where the helper writes the session. Follows the XDG Base Directory
 * specification so the file lands next to the other application config.
 */
function defaultAuthPath(environment: PathEnvironment = process.env): string {
	const configHome = environment['XDG_CONFIG_HOME'] ?? path.join(home(environment), '.config');

	return path.join(configHome, 'moxfield-api', 'auth.json');
}

/**
 * Browser profile the helper reuses between runs. Keeping it means the browser
 * holds the session cookie, so a second run skips the login form entirely.
 */
function defaultProfilePath(environment: PathEnvironment = process.env): string {
	const cacheHome = environment['XDG_CACHE_HOME'] ?? path.join(home(environment), '.cache');

	return path.join(cacheHome, 'moxfield-api', 'profile');
}

export type { PathEnvironment };
export { defaultAuthPath, defaultProfilePath };
