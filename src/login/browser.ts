import { constants } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import LoginPaths from './paths';

type Environment = Record<string, string | undefined>;

/**
 * Finds the browser executable the login helper drives. Playwright's bundled
 * Chromium is absent on purpose: it starts with `--enable-automation` and
 * Cloudflare Turnstile rejects it.
 */
class BrowserLocator {
	/**
	 * Browsers the helper can drive, best first.
	 */
	static candidates(platform: NodeJS.Platform, environment: Environment = process.env): string[] {
		if (platform === 'darwin') {
			const apps = path.join(LoginPaths.home(environment), 'Applications');

			return [
				'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
				'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
				path.join(apps, 'Google Chrome.app/Contents/MacOS/Google Chrome'),
				'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
				'/Applications/Chromium.app/Contents/MacOS/Chromium',
			];
		}

		if (platform === 'win32') {
			const windows = path.win32;
			const local = environment['LOCALAPPDATA'] ?? windows.join(LoginPaths.home(environment), 'AppData', 'Local');
			const programFiles = environment['PROGRAMFILES'] ?? String.raw`C:\Program Files`;

			return [
				windows.join(programFiles, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
				windows.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
				windows.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
				windows.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
				windows.join(programFiles, 'Chromium', 'Application', 'chrome.exe'),
			];
		}

		return [
			'/usr/bin/brave-browser',
			'/usr/bin/google-chrome',
			'/usr/bin/google-chrome-stable',
			'/usr/bin/microsoft-edge',
			'/usr/bin/chromium',
			'/usr/bin/chromium-browser',
			'/snap/bin/chromium',
		];
	}

	/**
	 * First line of Chromium's `DevToolsActivePort` file: the debugging port.
	 */
	static parseDevtoolsPort(content: string): number | undefined {
		const [line] = content.split('\n', 1);
		const port = Number.parseInt(line ?? '', 10);

		return Number.isSafeInteger(port) && port > 0 ? port : undefined;
	}

	static async resolve(
		explicit?: string,
		platform: NodeJS.Platform = process.platform,
		isInstalled?: (path: string) => Promise<boolean>,
		environment: Environment = process.env
	): Promise<string> {
		const installed = isInstalled ?? ((candidate: string) => this.isExecutable(candidate));

		if (explicit !== undefined) {
			if (!(await installed(explicit))) {
				throw new Error(`browser executable not found or not executable: ${explicit}`);
			}

			return explicit;
		}

		const candidates = this.candidates(platform, environment);
		for (const candidate of candidates) {
			// eslint-disable-next-line no-await-in-loop -- candidates are probed in order
			if (await installed(candidate)) {
				return candidate;
			}
		}

		throw new Error(`no supported browser found; pass --browser <path> (tried: ${candidates.join(', ')})`);
	}

	private static async isExecutable(path: string): Promise<boolean> {
		try {
			const metadata = await stat(path);
			if (!metadata.isFile()) {
				return false;
			}

			await access(path, constants.X_OK);

			return true;
		} catch {
			return false;
		}
	}
}

export default BrowserLocator;
