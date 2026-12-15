import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

type PathEnvironment = Record<string, string | undefined>;

/**
 * Locations used by the login helper. POSIX follows the XDG Base Directory
 * specification; Windows uses `%APPDATA%` and `%LOCALAPPDATA%` instead of
 * pretending `~/.config` exists there.
 */
class LoginPaths {
	/**
	 * Where the helper writes the session.
	 */
	static auth(environment: PathEnvironment = process.env, platform: NodeJS.Platform = process.platform): string {
		if (platform === 'win32') {
			const windows = path.win32;
			const roaming = environment['APPDATA'] ?? windows.join(this.home(environment), 'AppData', 'Roaming');

			return windows.join(roaming, 'moxfield-api', 'auth.json');
		}

		const configHome = environment['XDG_CONFIG_HOME'] ?? path.join(this.home(environment), '.config');

		return path.join(configHome, 'moxfield-api', 'auth.json');
	}

	static home(environment: PathEnvironment = process.env): string {
		return environment['HOME'] ?? homedir();
	}

	/**
	 * Browser profile the helper reuses between runs. Keeping it means the browser
	 * holds the session cookie, so a second run can skip the login form. It also
	 * keeps a copy of the refresh token, so it is created `0700` and can be deleted.
	 */
	static profile(environment: PathEnvironment = process.env, platform: NodeJS.Platform = process.platform): string {
		if (platform === 'win32') {
			const windows = path.win32;
			const local = environment['LOCALAPPDATA'] ?? windows.join(this.home(environment), 'AppData', 'Local');

			return windows.join(local, 'moxfield-api', 'profile');
		}

		const cacheHome = environment['XDG_CACHE_HOME'] ?? path.join(this.home(environment), '.cache');

		return path.join(cacheHome, 'moxfield-api', 'profile');
	}
}

export type { PathEnvironment };
export default LoginPaths;
