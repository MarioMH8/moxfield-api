import { stat } from 'node:fs/promises';
import process from 'node:process';

const MAC_BROWSERS = [
	'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/Applications/Chromium.app/Contents/MacOS/Chromium',
];

const LINUX_BROWSERS = [
	'/usr/bin/brave-browser',
	'/usr/bin/google-chrome',
	'/usr/bin/google-chrome-stable',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser',
];

const WINDOWS_BROWSERS = [
	String.raw`C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe`,
	String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
	String.raw`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
	String.raw`C:\Program Files\Chromium\Application\chrome.exe`,
];

function candidates(platform: NodeJS.Platform): string[] {
	if (platform === 'darwin') {
		return MAC_BROWSERS;
	}
	if (platform === 'win32') {
		return WINDOWS_BROWSERS;
	}

	return LINUX_BROWSERS;
}

/**
 *First line of Chromium's `DevToolsActivePort` file: the debugging port.
 */
function parseDevtoolsPort(content: string): number | undefined {
	const [line] = content.split('\n', 1);
	const port = Number.parseInt(line ?? '', 10);

	return Number.isSafeInteger(port) && port > 0 ? port : undefined;
}

async function isExecutable(path: string): Promise<boolean> {
	try {
		const metadata = await stat(path);

		return metadata.isFile();
	} catch {
		return false;
	}
}

/**
 * Resolves the browser the helper drives. Playwright's bundled Chromium cannot
 * pass Cloudflare Turnstile (it starts with `--enable-automation`), so the
 * helper always uses a browser already installed on the machine.
 */
async function resolveBrowser(explicit?: string, platform: NodeJS.Platform = process.platform): Promise<string> {
	if (explicit !== undefined) {
		if (!(await isExecutable(explicit))) {
			throw new Error(`browser executable not found: ${explicit}`);
		}

		return explicit;
	}

	for (const candidate of candidates(platform)) {
		// eslint-disable-next-line no-await-in-loop
		if (await isExecutable(candidate)) {
			return candidate;
		}
	}

	throw new Error(`no supported browser found; pass --browser <path> (tried: ${candidates(platform).join(', ')})`);
}

export { candidates, parseDevtoolsPort, resolveBrowser };
