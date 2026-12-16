import catalog from '../../data/catalog.json';
import index from '../../data/index.json';

import { hammingDistance, hashFromPixels } from '../shared/hash.js';
import { ART_REGION, TITLE_REGION } from '../shared/regions.js';
import { cosineSimilarity, normalizeVector } from '../shared/similarity.js';
import { bestNameMatch } from '../shared/text.js';
import { HASH_MAX_DISTANCE, HASH_MIN_MARGIN, HYBRID_OCR_MIN } from '../shared/thresholds.js';

const cardIndexById = new Map(catalog.map((card, position) => [card.id, position]));
const names = catalog.map(card => card.name);

let ocrWorkerPromise;
let mobilenetModelPromise;

function resultCard(catalogIndex) {
	return catalogIndex >= 0 ? catalog[catalogIndex] : undefined;
}

function formatDistance(distance) {
	return `${distance} / 256 bits`;
}

function scanHash(canvas) {
	const started = performance.now();
	const context = canvas.getContext('2d', { willReadFrequently: true });
	const image = context.getImageData(0, 0, canvas.width, canvas.height);
	const hash = hashFromPixels(image.data, canvas.width, canvas.height, 4);
	const scored = index.hash.entries
		.map(entry => ({
			catalogIndex: cardIndexById.get(entry.id) ?? -1,
			distance: hammingDistance(hash, entry.hash),
		}))
		.sort((left, right) => left.distance - right.distance);
	const best = scored[0];
	const runnerUp = scored[1];
	const margin = runnerUp === undefined ? 256 : runnerUp.distance - best.distance;
	const accepted = best.distance <= HASH_MAX_DISTANCE && margin >= HASH_MIN_MARGIN;

	return {
		engine: 'hash',
		catalogIndex: best.catalogIndex,
		card: resultCard(best.catalogIndex),
		distance: best.distance,
		margin,
		accepted,
		confidence: `${formatDistance(best.distance)} · margen ${margin}`,
		timeMs: performance.now() - started,
	};
}

function createTitleCanvas(canvas) {
	const left = Math.round(canvas.width * TITLE_REGION.x);
	const top = Math.round(canvas.height * TITLE_REGION.y);
	const cropWidth = Math.round(canvas.width * TITLE_REGION.width);
	const cropHeight = Math.round(canvas.height * TITLE_REGION.height);
	const output = document.createElement('canvas');
	output.width = cropWidth * 5;
	output.height = cropHeight * 5;
	const context = output.getContext('2d', { willReadFrequently: true });
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = 'high';
	context.drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, output.width, output.height);
	const pixels = context.getImageData(0, 0, output.width, output.height);
	const luma = new Float32Array(pixels.data.length / 4);
	let minimum = 255;
	let maximum = 0;
	for (let position = 0, pixel = 0; position < pixels.data.length; position += 4, pixel++) {
		const value = 0.299 * pixels.data[position] + 0.587 * pixels.data[position + 1] + 0.114 * pixels.data[position + 2];
		luma[pixel] = value;
		minimum = Math.min(minimum, value);
		maximum = Math.max(maximum, value);
	}
	const span = Math.max(1, maximum - minimum);
	for (let position = 0, pixel = 0; position < pixels.data.length; position += 4, pixel++) {
		const value = Math.round(((luma[pixel] - minimum) / span) * 255);
		pixels.data[position] = value;
		pixels.data[position + 1] = value;
		pixels.data[position + 2] = value;
		pixels.data[position + 3] = 255;
	}
	context.putImageData(pixels, 0, 0);

	return output;
}

async function getOcrWorker() {
	if (ocrWorkerPromise === undefined) {
		ocrWorkerPromise = (async () => {
			const { createWorker } = await import('tesseract.js');
			const worker = await createWorker('eng');
			await worker.setParameters({ user_defined_dpi: '300' });

			return worker;
		})();
	}

	return ocrWorkerPromise;
}

async function scanOcr(canvas) {
	const started = performance.now();
	const worker = await getOcrWorker();
	const titleCanvas = createTitleCanvas(canvas);
	const titleBlob = await new Promise(resolve => {
		titleCanvas.toBlob(resolve, 'image/png');
	});
	const recognition = await worker.recognize(titleBlob);
	const text = recognition.data.text;
	const match = bestNameMatch(text, names);
	const accepted = match.score >= HYBRID_OCR_MIN && match.index >= 0;

	return {
		engine: 'ocr',
		catalogIndex: match.index,
		card: resultCard(match.index),
		score: match.score,
		text: text.trim(),
		accepted,
		confidence: `${(match.score * 100).toFixed(1)}% texto`,
		timeMs: performance.now() - started,
	};
}

function createArtCanvas(canvas) {
	const left = Math.round(canvas.width * ART_REGION.x);
	const top = Math.round(canvas.height * ART_REGION.y);
	const cropWidth = Math.round(canvas.width * ART_REGION.width);
	const cropHeight = Math.round(canvas.height * ART_REGION.height);
	const output = document.createElement('canvas');
	output.width = 224;
	output.height = 224;
	const context = output.getContext('2d');
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = 'high';
	context.drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, 224, 224);

	return output;
}

async function getMobileNetModel() {
	if (mobilenetModelPromise === undefined) {
		mobilenetModelPromise = (async () => {
			const tf = await import('@tensorflow/tfjs');
			await tf.ready();
			const mobilenet = await import('@tensorflow-models/mobilenet');
			const load = mobilenet.load ?? mobilenet.default?.load;

			return load({ version: 2, alpha: 1 });
		})();
	}

	return mobilenetModelPromise;
}

async function scanMobileNet(canvas) {
	const started = performance.now();
	const model = await getMobileNetModel();
	const artCanvas = createArtCanvas(canvas);
	const embeddingTensor = model.infer(artCanvas, true);
	const embedding = normalizeVector(await embeddingTensor.data());
	embeddingTensor.dispose();
	const scored = index.mobilenet.entries
		.map(entry => ({
			catalogIndex: cardIndexById.get(entry.id) ?? -1,
			score: cosineSimilarity(embedding, entry.embedding),
		}))
		.sort((left, right) => right.score - left.score);
	const best = scored[0];
	const runnerUp = scored[1];
	const margin = runnerUp === undefined ? 1 : best.score - runnerUp.score;

	return {
		engine: 'mobilenet',
		catalogIndex: best.catalogIndex,
		card: resultCard(best.catalogIndex),
		score: best.score,
		margin,
		confidence: `${(best.score * 100).toFixed(1)}% coseno · margen ${margin.toFixed(3)}`,
		timeMs: performance.now() - started,
	};
}

function traceRow(result, status, detail) {
	return {
		engine: result.engine,
		status,
		card: result.card,
		detail: detail ?? result.confidence,
		timeMs: result.timeMs,
	};
}

async function scanCanvas(canvas, mode, onStatus = () => {}) {
	const started = performance.now();
	if (mode === 'hash') {
		const result = scanHash(canvas);

		return {
			card: result.card,
			engineUsed: 'hash',
			confidence: result.confidence,
			trace: [traceRow(result, result.accepted ? 'accepted' : 'rejected')],
			timeMs: performance.now() - started,
		};
	}
	if (mode === 'ocr') {
		onStatus('Ejecutando OCR…');
		const result = await scanOcr(canvas);

		return {
			card: result.card,
			engineUsed: 'ocr',
			confidence: result.confidence,
			trace: [traceRow(result, result.accepted ? 'accepted' : 'rejected')],
			timeMs: performance.now() - started,
		};
	}
	if (mode === 'mobilenet') {
		onStatus('Cargando / ejecutando MobileNet…');
		const result = await scanMobileNet(canvas);

		return {
			card: result.card,
			engineUsed: 'mobilenet',
			confidence: result.confidence,
			trace: [traceRow(result, 'fallback')],
			timeMs: performance.now() - started,
		};
	}

	const trace = [];
	const hashResult = scanHash(canvas);
	if (hashResult.accepted) {
		trace.push(traceRow(hashResult, 'accepted', `${hashResult.confidence} · aceptado`));

		return {
			card: hashResult.card,
			engineUsed: 'hash',
			confidence: hashResult.confidence,
			trace,
			timeMs: performance.now() - started,
		};
	}
	trace.push(traceRow(hashResult, 'rejected', `${hashResult.confidence} · no supera el umbral`));

	onStatus('Hash sin confianza; ejecutando OCR…');
	const ocrResult = await scanOcr(canvas);
	if (ocrResult.accepted && ocrResult.card !== undefined) {
		trace.push(traceRow(ocrResult, 'accepted', `${ocrResult.confidence} · texto: “${ocrResult.text || '—'}”`));

		return {
			card: ocrResult.card,
			engineUsed: 'ocr',
			confidence: ocrResult.confidence,
			trace,
			timeMs: performance.now() - started,
		};
	}
	trace.push(traceRow(ocrResult, 'rejected', `${ocrResult.confidence} · texto: “${ocrResult.text || '—'}”`));

	onStatus('OCR sin confianza; ejecutando MobileNet…');
	const mobileResult = await scanMobileNet(canvas);
	trace.push(traceRow(mobileResult, 'fallback'));

	return {
		card: mobileResult.card,
		engineUsed: 'mobilenet',
		confidence: mobileResult.confidence,
		trace,
		timeMs: performance.now() - started,
	};
}

export { catalog, index, scanCanvas };
