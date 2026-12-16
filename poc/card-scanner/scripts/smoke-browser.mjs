import { existsSync } from 'node:fs';
import path from 'node:path';

import { chromium } from 'playwright-core';

import catalog from '../data/catalog.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dir, '..');
const BROWSER_CANDIDATES = [
	process.env['POC_BROWSER'],
	'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
].filter(candidate => candidate !== undefined);
const browserPath = BROWSER_CANDIDATES.find(candidate => existsSync(candidate));
if (browserPath === undefined) {
	throw new Error('No supported Chromium browser found; set POC_BROWSER');
}
const URL = process.env['POC_URL'] ?? 'http://127.0.0.1:4173';
const solRing = catalog.find(card => card.name === 'Sol Ring');
const imagePath = path.join(ROOT, 'data', solRing.localImage);

const browser = await chromium.launch({
	executablePath: browserPath,
	headless: true,
	args: [
		'--use-fake-ui-for-media-stream',
		'--use-fake-device-for-media-stream',
		'--autoplay-policy=no-user-gesture-required',
	],
});
const context = await browser.newContext({ permissions: ['camera'] });
const page = await context.newPage();
const errors = [];
page.on('console', message => {
	if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', error => errors.push(error.message));

await page.goto(URL, { waitUntil: 'networkidle' });
console.log('chip:', await page.locator('#catalog-chip').textContent());

// 1. Upload path, hybrid mode (clean card goes through hash).
await page.locator('#file-input').setInputFiles(imagePath);
await page.waitForFunction(() => document.querySelector('#result-name')?.textContent === 'Sol Ring', undefined, { timeout: 60_000 });
console.log('hybrid:', await page.locator('#result-engine').textContent(), '|', await page.locator('#result-confidence').textContent());
console.log('trace items:', await page.locator('#trace li').count());

// 2. OCR mode.
await page.locator('#mode').selectOption('ocr');
await page.waitForFunction(() => document.querySelector('#result-engine')?.textContent === 'OCR' && !document.querySelector('#result')?.hidden, undefined, { timeout: 60_000 });
console.log('ocr:', await page.locator('#result-name').textContent(), '|', await page.locator('#result-confidence').textContent());

// 3. MobileNet mode.
await page.locator('#mode').selectOption('mobilenet');
await page.waitForFunction(() => document.querySelector('#result-engine')?.textContent === 'MobileNetV2' && !document.querySelector('#result')?.hidden, undefined, { timeout: 120_000 });
console.log('mobilenet:', await page.locator('#result-name').textContent(), '|', await page.locator('#result-confidence').textContent());

// 4. Camera start with fake device.
await page.locator('#start-camera-sidebar').click();
await page.waitForFunction(() => document.querySelector('#status')?.textContent?.includes('Cámara activa'), undefined, { timeout: 15_000 });
console.log('camera status:', await page.locator('#status').textContent());
await page.locator('#stop-camera').click();

console.log('errors:', errors);
await browser.close();
if (errors.length > 0) process.exitCode = 1;
