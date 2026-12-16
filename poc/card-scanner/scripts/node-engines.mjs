import mobilenet from '@tensorflow-models/mobilenet';
import * as tf from '@tensorflow/tfjs';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';

import { hammingDistance, hashFromPixels } from '../src/shared/hash.js';
import { ART_REGION, TITLE_REGION } from '../src/shared/regions.js';
import { cosineSimilarity, normalizeVector } from '../src/shared/similarity.js';
import { bestNameMatch } from '../src/shared/text.js';

function resolveEntry(entries, index, catalog) {
	const entry = index >= 0 ? entries[index] : undefined;
	const card = entry === undefined ? undefined : catalog.find(candidate => candidate.id === entry.id);
	const catalogIndex = card === undefined ? -1 : catalog.indexOf(card);

	return { card, catalogIndex };
}

function createHashEngine(index, catalog) {
	const entries = index.hash.entries;

	return {
		kind: 'hash',
		scan(rgb, width, height) {
			const started = performance.now();
			const hash = hashFromPixels(rgb, width, height, 3);
			const scored = entries
				.map((entry, entryIndex) => ({
					distance: hammingDistance(hash, entry.hash),
					entryIndex,
				}))
				.sort((left, right) => left.distance - right.distance);
			const best = scored[0];
			const runnerUp = scored[1];
			const { card, catalogIndex } = resolveEntry(entries, best.entryIndex, catalog);

			return {
				card,
				catalogIndex,
				distance: best.distance,
				margin: runnerUp === undefined ? 256 : runnerUp.distance - best.distance,
				timeMs: performance.now() - started,
			};
		},
	};
}

async function createOcrEngine(catalog) {
	const worker = await createWorker('eng');
	await worker.setParameters({ user_defined_dpi: '300' });
	const names = catalog.map(card => card.name);

	return {
		kind: 'ocr',
		async scan(rgb, width, height) {
			const started = performance.now();
			const left = Math.round(width * TITLE_REGION.x);
			const top = Math.round(height * TITLE_REGION.y);
			const cropWidth = Math.round(width * TITLE_REGION.width);
			const cropHeight = Math.round(height * TITLE_REGION.height);
			const png = await sharp(rgb, { raw: { width, height, channels: 3 } })
				.extract({ left, top, width: cropWidth, height: cropHeight })
				.resize(cropWidth * 3, cropHeight * 3, { kernel: 'lanczos3' })
				.grayscale()
				.normalize()
				.png()
				.toBuffer();
			const result = await worker.recognize(png);
			const text = result.data.text;
			const match = bestNameMatch(text, names);
			const card = match.index >= 0 ? catalog[match.index] : undefined;

			return {
				card,
				catalogIndex: match.index,
				score: match.score,
				text,
				timeMs: performance.now() - started,
			};
		},
		async close() {
			await worker.terminate();
		},
	};
}

async function createMobileNetEngine(index, catalog) {
	const entries = index.mobilenet.entries;
	const model = await mobilenet.load({ version: 2, alpha: 1 });

	return {
		kind: 'mobilenet',
		async scan(rgb, width, height) {
			const started = performance.now();
			const left = Math.round(width * ART_REGION.x);
			const top = Math.round(height * ART_REGION.y);
			const cropWidth = Math.round(width * ART_REGION.width);
			const cropHeight = Math.round(height * ART_REGION.height);
			const artRgb = await sharp(rgb, { raw: { width, height, channels: 3 } })
				.extract({ left, top, width: cropWidth, height: cropHeight })
				.resize(224, 224, { fit: 'fill' })
				.raw()
				.toBuffer();
			const input = tf.tensor3d(artRgb, [224, 224, 3], 'float32');
			const embeddingTensor = model.infer(input, true);
			const embedding = normalizeVector(await embeddingTensor.data());
			embeddingTensor.dispose();
			input.dispose();

			const scored = entries
				.map((entry, entryIndex) => ({
					entryIndex,
					score: cosineSimilarity(embedding, entry.embedding),
				}))
				.sort((leftScore, rightScore) => rightScore.score - leftScore.score);
			const best = scored[0];
			const runnerUp = scored[1];
			const { card, catalogIndex } = resolveEntry(entries, best.entryIndex, catalog);

			return {
				card,
				catalogIndex,
				score: best.score,
				margin: runnerUp === undefined ? 1 : best.score - runnerUp.score,
				timeMs: performance.now() - started,
			};
		},
	};
}

export { createHashEngine, createMobileNetEngine, createOcrEngine };
