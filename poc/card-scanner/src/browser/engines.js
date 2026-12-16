import catalog from '../../data/catalog.json';
import index from '../../data/index.json';

import { hammingDistanceOffset, hashCardFromPixels, hashFromPixels } from '../shared/hash.js';
import { parseMoxfieldIndex } from '../shared/moxfield-index.js';
import { ART_REGION, CARD_HEIGHT, CARD_WIDTH, TITLE_REGION } from '../shared/regions.js';

const hashCropCanvas = document.createElement('canvas');
hashCropCanvas.width = CARD_WIDTH;
hashCropCanvas.height = CARD_HEIGHT;
const hashCropContext = hashCropCanvas.getContext('2d', { willReadFrequently: true });
hashCropContext.imageSmoothingEnabled = true;
hashCropContext.imageSmoothingQuality = 'high';
import { cosineSimilarity, normalizeVector } from '../shared/similarity.js';
import { createNameMatcher } from '../shared/text.js';
import { HASH_EXTENDED_MAX_DISTANCE, isHashMatchAccepted } from '../shared/thresholds.js';

const MOXFIELD_MANIFEST_URL = '/moxfield-scanner/v3/manifest.json';
const MOXFIELD_INDEX_FILE = /^scanner-index\.[0-9a-f]{16}\.bin$/;
const OCR_ACCEPT_MIN = 0.72;
const MOBILENET_MIN_SCORE = 0.6;
const MOBILENET_MIN_MARGIN = 0.01;
const TITLE_REGION_TIGHT = { height: 0.09, width: 0.7, x: 0.04, y: 0.035 };
const HASH_REGIONS = [
	{ height: 1, width: 1, x: 0, y: 0 },
	{ height: 0.93, width: 0.93, x: 0.035, y: 0.035 },
	{ height: 0.86, width: 0.86, x: 0.07, y: 0.07 },
	{ height: 0.79, width: 0.79, x: 0.105, y: 0.105 },
	{ height: 0.72, width: 0.72, x: 0.14, y: 0.14 },
	{ height: 0.65, width: 0.65, x: 0.175, y: 0.175 },
];

const cardIndexById = new Map(catalog.map((card, position) => [card.id, position]));
const demoByName = new Map(catalog.map(card => [card.name, card]));
const detailCache = new Map();

let moxfieldIndexPromise;
let ocrWorkerPromise;
let mobilenetModelPromise;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

function resultCard(catalogIndex) {
	return catalogIndex >= 0 ? catalog[catalogIndex] : undefined;
}

function formatDistance(distance) {
	return `${distance} / 256 bits`;
}

async function getMoxfieldIndex(onStatus = () => {}) {
	if (moxfieldIndexPromise === undefined) {
		moxfieldIndexPromise = (async () => {
			onStatus('Descargando índice de Moxfield…');
			const manifestResponse = await fetch(MOXFIELD_MANIFEST_URL);
			if (!manifestResponse.ok) {
				throw new Error(`No se pudo cargar el manifest de Moxfield (${manifestResponse.status})`);
			}
			const manifest = await manifestResponse.json();
			if (typeof manifest.file !== 'string' || !MOXFIELD_INDEX_FILE.test(manifest.file)) {
				throw new Error('El manifest de Moxfield no apunta a un índice válido');
			}
			onStatus('Descargando índice de Moxfield (~4,6 MB)…');
			const indexResponse = await fetch(`/moxfield-scanner/v3/${manifest.file}`);
			if (!indexResponse.ok) {
				throw new Error(`No se pudo cargar el índice de Moxfield (${indexResponse.status})`);
			}
			const parsed = parseMoxfieldIndex(await indexResponse.arrayBuffer());
			parsed.matchName = createNameMatcher(parsed.names);

			return parsed;
		})().catch(error => {
			moxfieldIndexPromise = undefined;
			throw error;
		});
	}

	return moxfieldIndexPromise;
}

function stubCard(name, printing) {
	const demo = demoByName.get(name);
	if (
		demo !== undefined &&
		(printing?.set === undefined ||
			(demo.set === printing.set &&
				(printing.collectorNumber === undefined || demo.collectorNumber === printing.collectorNumber)))
	) {
		return demo;
	}
	const set = printing?.set ?? '';
	const collectorNumber = printing?.collectorNumber ?? '';

	return {
		collectorNumber,
		id: `moxfield:${name}:${set}:${collectorNumber}`,
		imageUrl: '',
		name,
		set,
		setName: '',
		scryfallUri: '',
	};
}

async function resolveCardDetails(card) {
	if (card.imageUrl !== '' || card.name === undefined) {
		return card;
	}
	const key = `${card.set}|${card.collectorNumber}|${card.name}`;
	if (!detailCache.has(key)) {
		detailCache.set(
			key,
			(async () => {
				const headers = { Accept: 'application/json' };
				let response;
				if (card.set !== '' && card.collectorNumber !== '') {
					response = await fetch(
						`https://api.scryfall.com/cards/${encodeURIComponent(card.set)}/${encodeURIComponent(card.collectorNumber)}`,
						{ headers }
					);
				}
				if (response === undefined || !response.ok) {
					response = await fetch(`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(card.name)}`, {
						headers,
					});
				}
				if (!response.ok) {
					throw new Error(`Scryfall respondió ${response.status}`);
				}
				const scryfallCard = await response.json();
				const imageUrl =
					scryfallCard.image_uris?.normal ?? scryfallCard.card_faces?.[0]?.image_uris?.normal ?? '';

				return {
					...card,
					collectorNumber: scryfallCard.collector_number ?? card.collectorNumber,
					id: scryfallCard.id ?? card.id,
					imageUrl,
					name: scryfallCard.name ?? card.name,
					scryfallUri: scryfallCard.scryfall_uri ?? '',
					set: scryfallCard.set ?? card.set,
					setName: scryfallCard.set_name ?? '',
				};
			})()
		);
	}

	return detailCache.get(key);
}

function resolveMoxfieldPrinting(moxfield, nameIndex, frameHash) {
	const start = moxfield.nameStarts[nameIndex];
	const end = moxfield.nameStarts[nameIndex + 1];
	const distances = new Uint16Array(end - start);
	let bestDistance = 257;
	for (let entry = start; entry < end; entry++) {
		const distance = hammingDistanceOffset(frameHash, moxfield.hashes, 8 * entry);
		distances[entry - start] = distance;
		if (distance < bestDistance) {
			bestDistance = distance;
		}
	}
	if (bestDistance > HASH_EXTENDED_MAX_DISTANCE) {
		return undefined;
	}
	const setIndexes = new Set();
	const printingPairs = new Map();
	for (let entry = start; entry < end; entry++) {
		if (distances[entry - start] >= bestDistance + 36) {
			continue;
		}
		for (let position = moxfield.printingStarts[entry]; position < moxfield.printingStarts[entry + 1]; position++) {
			const setIndex = moxfield.printings[2 * position];
			const collectorNumberIndex = moxfield.printings[2 * position + 1];
			setIndexes.add(setIndex);
			printingPairs.set(`${setIndex}:${collectorNumberIndex}`, {
				collectorNumberIndex,
				setIndex,
			});
		}
	}
	if (setIndexes.size !== 1) {
		return undefined;
	}
	const [setIndex] = setIndexes;
	const pairsForSet = [...printingPairs.values()].filter(pair => pair.setIndex === setIndex);
	if (pairsForSet.length !== 1) {
		return { set: moxfield.sets[setIndex] };
	}

	return {
		collectorNumber: moxfield.collectorNumbers[pairsForSet[0].collectorNumberIndex],
		set: moxfield.sets[setIndex],
	};
}

function matchMoxfieldHash(moxfield, hash) {
	let bestName = -1;
	let bestDistance = 257;
	let runnerUpName = -1;
	let runnerUpDistance = 257;
	for (let entry = 0; entry < moxfield.entryCount; entry++) {
		const distance = hammingDistanceOffset(hash, moxfield.hashes, 8 * entry);
		const nameIndex = moxfield.nameIndexes[entry];
		if (distance < bestDistance) {
			if (nameIndex !== bestName) {
				runnerUpName = bestName;
				runnerUpDistance = bestDistance;
			}
			bestName = nameIndex;
			bestDistance = distance;
		} else if (distance < runnerUpDistance && nameIndex !== bestName) {
			runnerUpName = nameIndex;
			runnerUpDistance = distance;
		}
	}
	const margin = runnerUpName < 0 ? 256 : runnerUpDistance - bestDistance;
	const accepted = bestName >= 0 && isHashMatchAccepted(bestDistance, margin);
	const name = bestName >= 0 ? moxfield.names[bestName] : undefined;
	const printing = accepted ? resolveMoxfieldPrinting(moxfield, bestName, hash) : undefined;

	return {
		accepted,
		card: name === undefined ? undefined : stubCard(name, printing),
		catalogIndex: bestName,
		confidence: `${formatDistance(bestDistance)} · margen ${margin}`,
		distance: bestDistance,
		engine: 'hash',
		margin,
	};
}

function hashForRegion(canvas, region) {
	if (region.x === 0 && region.y === 0 && region.width === 1 && region.height === 1) {
		const context = canvas.getContext('2d', { willReadFrequently: true });
		const image = context.getImageData(0, 0, canvas.width, canvas.height);
		return hashCardFromPixels(image.data, canvas.width, canvas.height, 4);
	}
	const { canvas: cropped, context } = createCanvas(CARD_WIDTH, CARD_HEIGHT, true);
	context.drawImage(
		canvas,
		region.x * canvas.width,
		region.y * canvas.height,
		region.width * canvas.width,
		region.height * canvas.height,
		0,
		0,
		CARD_WIDTH,
		CARD_HEIGHT
	);
	const image = context.getImageData(0, 0, CARD_WIDTH, CARD_HEIGHT);
	return hashCardFromPixels(image.data, CARD_WIDTH, CARD_HEIGHT, 4);
}

async function scanHash(canvas, onStatus) {
	const started = performance.now();
	const moxfield = await getMoxfieldIndex(onStatus);
	let bestRejected;
	for (const region of HASH_REGIONS) {
		const hash = hashForRegion(canvas, region);
		const result = matchMoxfieldHash(moxfield, hash);
		if (result.accepted) {
			result.timeMs = performance.now() - started;
			return result;
		}
		if (bestRejected === undefined || result.distance < bestRejected.distance) {
			bestRejected = result;
		}
	}
	const fallback = bestRejected ?? {
		accepted: false,
		card: undefined,
		catalogIndex: -1,
		confidence: 'sin candidato',
		distance: 257,
		engine: 'hash',
		margin: 0,
	};
	fallback.timeMs = performance.now() - started;
	return fallback;
}

async function evaluateHashRegion(sourceCanvas, rect) {
	const started = performance.now();
	const moxfield = await getMoxfieldIndex();
	hashCropContext.drawImage(
		sourceCanvas,
		rect.left,
		rect.top,
		rect.width,
		rect.height,
		0,
		0,
		CARD_WIDTH,
		CARD_HEIGHT
	);
	const image = hashCropContext.getImageData(0, 0, CARD_WIDTH, CARD_HEIGHT);
	const hash = hashCardFromPixels(image.data, CARD_WIDTH, CARD_HEIGHT, 4);
	const result = matchMoxfieldHash(moxfield, hash);
	result.timeMs = performance.now() - started;

	return result;
}

function createCanvas(width, height, willReadFrequently = false) {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d', { willReadFrequently });
	if (context === null) {
		throw new Error('No se pudo crear el contexto 2D del canvas');
	}
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = 'high';

	return { canvas, context };
}

function createTitleCanvas(canvas, region = TITLE_REGION, variant = 'normalize') {
	const left = Math.round(canvas.width * region.x);
	const top = Math.round(canvas.height * region.y);
	const cropWidth = Math.round(canvas.width * region.width);
	const cropHeight = Math.round(canvas.height * region.height);
	const { canvas: output, context } = createCanvas(cropWidth * 5, cropHeight * 5, true);
	if (variant === 'nearest' || variant === 'nearest-contrast') {
		context.imageSmoothingEnabled = false;
	}
	context.drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, output.width, output.height);
	const pixels = context.getImageData(0, 0, output.width, output.height);
	const width = output.width;
	const height = output.height;
	const normalized = new Float32Array(width * height);
	let minimum = 255;
	let maximum = 0;
	for (let position = 0, pixel = 0; position < pixels.data.length; position += 4, pixel++) {
		const value =
			0.299 * pixels.data[position] + 0.587 * pixels.data[position + 1] + 0.114 * pixels.data[position + 2];
		normalized[pixel] = value;
		minimum = Math.min(minimum, value);
		maximum = Math.max(maximum, value);
	}
	const span = Math.max(1, maximum - minimum);
	for (let pixel = 0; pixel < normalized.length; pixel++) {
		normalized[pixel] = ((normalized[pixel] - minimum) / span) * 255;
	}
	const values = new Float32Array(normalized.length);
	if (variant === 'contrast' || variant === 'nearest-contrast') {
		for (let index = 0; index < normalized.length; index++) {
			values[index] = normalized[index] * 1.8 - 100;
		}
	} else {
		values.set(normalized);
	}
	for (let position = 0, pixel = 0; position < pixels.data.length; position += 4, pixel++) {
		const value = Math.round(clamp(values[pixel], 0, 255));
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

async function recognizeTitle(worker, canvas, region, variant) {
	const titleCanvas = createTitleCanvas(canvas, region, variant);
	const titleBlob = await new Promise(resolve => {
		titleCanvas.toBlob(resolve, 'image/png');
	});
	const recognition = await worker.recognize(titleBlob);

	return recognition.data.text;
}

function isAcceptedOcr(match) {
	if (match.textLength < 4) {
		return false;
	}
	if (match.textLength >= 8) {
		return match.score >= OCR_ACCEPT_MIN;
	}

	return match.score >= 0.88;
}

async function scanOcr(sourceCanvas, fallbackCanvas = sourceCanvas) {
	const started = performance.now();
	const moxfield = await getMoxfieldIndex();
	const worker = await getOcrWorker();
	const attempts = [
		{ canvas: sourceCanvas, region: TITLE_REGION, variant: 'normalize' },
		{ canvas: sourceCanvas, region: TITLE_REGION_TIGHT, variant: 'normalize' },
		{ canvas: sourceCanvas, region: TITLE_REGION, variant: 'contrast' },
		{ canvas: sourceCanvas, region: TITLE_REGION_TIGHT, variant: 'contrast' },
		{ canvas: fallbackCanvas, region: TITLE_REGION, variant: 'normalize' },
		{ canvas: fallbackCanvas, region: TITLE_REGION, variant: 'contrast' },
	];
	let bestText = '';
	let bestMatch = { index: -1, score: 0, textLength: 0 };
	for (const attempt of attempts) {
		// eslint-disable-next-line no-await-in-loop -- se prueban variantes hasta obtener una lectura fiable
		const text = await recognizeTitle(worker, attempt.canvas, attempt.region, attempt.variant);
		const match = moxfield.matchName(text);
		if (match.score > bestMatch.score) {
			bestText = text;
			bestMatch = match;
		}
		if (isAcceptedOcr(match)) {
			break;
		}
	}
	const name = bestMatch.index >= 0 ? moxfield.names[bestMatch.index] : undefined;
	const accepted = name !== undefined && isAcceptedOcr(bestMatch);

	return {
		accepted,
		card: name === undefined ? undefined : stubCard(name, undefined),
		catalogIndex: bestMatch.index,
		confidence: `${(bestMatch.score * 100).toFixed(1)}% texto`,
		engine: 'ocr',
		score: bestMatch.score,
		text: bestText.trim(),
		timeMs: performance.now() - started,
	};
}

function createArtCanvas(canvas) {
	const left = Math.round(canvas.width * ART_REGION.x);
	const top = Math.round(canvas.height * ART_REGION.y);
	const cropWidth = Math.round(canvas.width * ART_REGION.width);
	const cropHeight = Math.round(canvas.height * ART_REGION.height);
	const { canvas: output, context } = createCanvas(224, 224);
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

			return load({ alpha: 1, version: 2 });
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
	const accepted = best.score >= MOBILENET_MIN_SCORE && margin >= MOBILENET_MIN_MARGIN;

	return {
		accepted,
		card: resultCard(best.catalogIndex),
		catalogIndex: best.catalogIndex,
		confidence: `${(best.score * 100).toFixed(1)}% coseno · margen ${margin.toFixed(3)}`,
		engine: 'mobilenet',
		margin,
		score: best.score,
		timeMs: performance.now() - started,
	};
}

function traceRow(result, status, detail) {
	return {
		card: result.card,
		detail: detail ?? result.confidence,
		engine: result.engine,
		status,
		timeMs: result.timeMs,
	};
}

async function scanCanvas(canvas, mode, onStatus = () => {}, ocrSource = canvas) {
	const started = performance.now();
	if (mode === 'hash') {
		const result = await scanHash(canvas, onStatus);

		return {
			card: result.card,
			confidence: result.confidence,
			engineUsed: 'hash',
			timeMs: performance.now() - started,
			trace: [traceRow(result, result.accepted ? 'accepted' : 'rejected')],
		};
	}
	if (mode === 'ocr') {
		onStatus('Cargando índice de Moxfield y ejecutando OCR…');
		const result = await scanOcr(ocrSource, canvas);

		return {
			card: result.card,
			confidence: result.confidence,
			engineUsed: 'ocr',
			timeMs: performance.now() - started,
			trace: [traceRow(result, result.accepted ? 'accepted' : 'rejected')],
		};
	}
	if (mode === 'mobilenet') {
		onStatus('Cargando / ejecutando MobileNet…');
		const result = await scanMobileNet(canvas);

		return {
			card: result.card,
			confidence: result.confidence,
			engineUsed: 'mobilenet',
			timeMs: performance.now() - started,
			trace: [traceRow(result, result.accepted ? 'accepted' : 'rejected')],
		};
	}

	const trace = [];
	const hashResult = await scanHash(canvas, onStatus);
	if (hashResult.accepted) {
		trace.push(traceRow(hashResult, 'accepted', `${hashResult.confidence} · aceptado`));

		return {
			card: hashResult.card,
			confidence: hashResult.confidence,
			engineUsed: 'hash',
			timeMs: performance.now() - started,
			trace,
		};
	}
	trace.push(traceRow(hashResult, 'rejected', `${hashResult.confidence} · no supera el umbral`));

	onStatus('Hash sin confianza; ejecutando OCR…');
	const ocrResult = await scanOcr(ocrSource, canvas);
	if (ocrResult.accepted && ocrResult.card !== undefined) {
		trace.push(traceRow(ocrResult, 'accepted', `${ocrResult.confidence} · texto: “${ocrResult.text || '—'}”`));

		return {
			card: ocrResult.card,
			confidence: ocrResult.confidence,
			engineUsed: 'ocr',
			timeMs: performance.now() - started,
			trace,
		};
	}
	trace.push(traceRow(ocrResult, 'rejected', `${ocrResult.confidence} · texto: “${ocrResult.text || '—'}”`));

	onStatus('OCR sin confianza; ejecutando MobileNet…');
	const mobileResult = await scanMobileNet(canvas);
	if (mobileResult.accepted) {
		trace.push(traceRow(mobileResult, 'accepted', `${mobileResult.confidence} · aceptado`));

		return {
			card: mobileResult.card,
			confidence: mobileResult.confidence,
			engineUsed: 'mobilenet',
			timeMs: performance.now() - started,
			trace,
		};
	}
	trace.push(traceRow(mobileResult, 'rejected', `${mobileResult.confidence} · no supera el umbral`));

	return {
		card: undefined,
		confidence: mobileResult.confidence,
		engineUsed: 'mobilenet',
		timeMs: performance.now() - started,
		trace,
	};
}

export { catalog, evaluateHashRegion, getMoxfieldIndex, index, resolveCardDetails, scanCanvas };
