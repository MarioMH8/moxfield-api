import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import CARD_NAMES from './cards.mjs';

const ROOT = path.resolve(import.meta.dir, '..');
const DATA_DIR = path.join(ROOT, 'data');
const IMAGE_DIR = path.join(DATA_DIR, 'images');
const CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const API = 'https://api.scryfall.com';
const USER_AGENT = 'moxfield-card-scanner-poc/0.1';
const DELAY_MS = 150;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function getJson(url) {
	for (let attempt = 0; attempt < 5; attempt++) {
		// eslint-disable-next-line no-await-in-loop -- retry backoff is sequential by nature
		const response = await fetch(url, {
			headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
		});
		if (response.ok) {
			// eslint-disable-next-line no-await-in-loop -- response body is read once per attempt
			return response.json();
		}
		if (response.status !== 429) {
			throw new Error(`Scryfall ${response.status} for ${url}`);
		}
		const retryAfter = Number.parseInt(response.headers.get('retry-after') ?? '2', 10);
		// eslint-disable-next-line no-await-in-loop -- back off before retrying the same request
		await sleep(Number.isFinite(retryAfter) ? retryAfter * 1000 : 2000);
	}
	throw new Error(`Scryfall rate limited ${url}`);
}

async function fetchCard(name, index) {
	const card = await getJson(`${API}/cards/named?exact=${encodeURIComponent(name)}`);
	const imageUrl = card.image_uris?.normal ?? card.card_faces?.[0]?.image_uris?.normal;
	if (imageUrl === undefined) {
		throw new Error(`No normal image for ${name}`);
	}

	const imagePath = path.join(IMAGE_DIR, `${card.id}.jpg`);
	try {
		await readFile(imagePath);
	} catch {
		const response = await fetch(imageUrl, { headers: { 'User-Agent': USER_AGENT } });
		if (!response.ok) {
			throw new Error(`Image ${response.status} for ${name}`);
		}
		await writeFile(imagePath, new Uint8Array(await response.arrayBuffer()));
	}

	return {
		id: card.id,
		name: card.name,
		set: card.set,
		setName: card.set_name,
		collectorNumber: card.collector_number,
		scryfallUri: card.scryfall_uri,
		imageUrl,
		localImage: `images/${card.id}.jpg`,
		split: index % 2 === 0 ? 'tune' : 'test',
	};
}

await mkdir(IMAGE_DIR, { recursive: true });

const catalog = [];
for (const [index, name] of CARD_NAMES.entries()) {
	const entry = await fetchCard(name, index);
	catalog.push(entry);
	console.log(`${String(index + 1).padStart(2, '0')}/${CARD_NAMES.length} ${entry.name} (${entry.set})`);
	await sleep(DELAY_MS);
}

await writeFile(CATALOG_PATH, `${JSON.stringify(catalog, undefined, '\t')}\n`);
console.log(`Wrote ${catalog.length} cards to ${path.relative(ROOT, CATALOG_PATH)}`);
