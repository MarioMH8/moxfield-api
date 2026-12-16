import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import mobilenet from '@tensorflow-models/mobilenet';
import * as tf from '@tensorflow/tfjs';
import sharp from 'sharp';

import { hashFromPixels } from '../src/shared/hash.js';
import { ART_REGION } from '../src/shared/regions.js';
import { normalizeVector } from '../src/shared/similarity.js';

const ROOT = path.resolve(import.meta.dir, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const INDEX_PATH = path.join(DATA_DIR, 'index.json');

const catalog = JSON.parse(await readFile(CATALOG_PATH, 'utf8'));
const model = await mobilenet.load({ version: 2, alpha: 1 });

const hashEntries = [];
const embeddingEntries = [];

for (const [index, card] of catalog.entries()) {
	const imagePath = path.join(DATA_DIR, card.localImage);
	// eslint-disable-next-line no-await-in-loop -- sequential card preparation keeps memory flat
	const image = sharp(imagePath).removeAlpha();
	// eslint-disable-next-line no-await-in-loop -- see above
	const { data: fullRgb, info } = await image.clone().raw().toBuffer({ resolveWithObject: true });
	const hash = hashFromPixels(fullRgb, info.width, info.height, info.channels);

	const left = Math.round(info.width * ART_REGION.x);
	const top = Math.round(info.height * ART_REGION.y);
	const width = Math.round(info.width * ART_REGION.width);
	const height = Math.round(info.height * ART_REGION.height);
	// eslint-disable-next-line no-await-in-loop -- see above
	const artRgb = await image
		.clone()
		.extract({ left, top, width, height })
		.resize(224, 224, { fit: 'fill' })
		.raw()
		.toBuffer();

	const input = tf.tensor3d(artRgb, [224, 224, 3], 'float32');
	const embeddingTensor = model.infer(input, true);
	const rawEmbedding = await embeddingTensor.data();
	embeddingTensor.dispose();
	input.dispose();
	const embedding = normalizeVector(rawEmbedding);

	hashEntries.push({ id: card.id, hash });
	embeddingEntries.push({ id: card.id, embedding: Array.from(embedding, value => Number(value.toFixed(5))) });

	console.log(
		`${String(index + 1).padStart(2, '0')}/${catalog.length} ${card.name} · ${info.width}x${info.height}`
	);
}

const indexFile = {
	generatedAt: new Date().toISOString(),
	hash: {
		description: 'DCT 16x16 median hash of the full card, 256 bits as 8 uint32',
		entries: hashEntries,
	},
	mobilenet: {
		description: 'MobileNetV2 1.0 224 (ImageNet) embedding of the art crop, L2-normalized',
		model: 'mobilenet_v2_1.0_224',
		dimension: embeddingEntries[0]?.embedding.length ?? 0,
		entries: embeddingEntries,
	},
};

await mkdir(DATA_DIR, { recursive: true });
await writeFile(INDEX_PATH, `${JSON.stringify(indexFile)}\n`);
console.log(`Wrote scan index to ${path.relative(ROOT, INDEX_PATH)}`);
