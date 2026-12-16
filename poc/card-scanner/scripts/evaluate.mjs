import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { HASH_MAX_DISTANCE, HASH_MIN_MARGIN } from '../src/shared/thresholds.js';
import { CONDITIONS, renderCondition } from './frame-renderer.mjs';
import { createHashEngine, createMobileNetEngine, createOcrEngine } from './node-engines.mjs';

const ROOT = path.resolve(import.meta.dir, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CATALOG_PATH = path.join(DATA_DIR, 'catalog.json');
const INDEX_PATH = path.join(DATA_DIR, 'index.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'evaluation.json');

const limitArgument = process.argv.find(argument => argument.startsWith('--limit='));
const limit = limitArgument === undefined ? undefined : Number.parseInt(limitArgument.slice('--limit='.length), 10);

const catalog = JSON.parse(await readFile(CATALOG_PATH, 'utf8'));
const index = JSON.parse(await readFile(INDEX_PATH, 'utf8'));
const cards = limit === undefined || Number.isNaN(limit) ? catalog : catalog.slice(0, limit);
const conditionNames = Object.keys(CONDITIONS);

console.log(`Preparing ${cards.length} cards × ${conditionNames.length} conditions`);
const hashEngine = createHashEngine(index, catalog);
console.log('Creating OCR worker...');
const ocrEngine = await createOcrEngine(catalog);
console.log('Loading MobileNetV2...');
const mobilenetEngine = await createMobileNetEngine(index, catalog);

const samples = [];
for (const [cardPosition, card] of cards.entries()) {
	const imagePath = path.join(DATA_DIR, card.localImage);
	// eslint-disable-next-line no-await-in-loop -- cards are processed one at a time to keep memory flat
	const { data: cardRgb, info } = await sharp(imagePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	for (const condition of conditionNames) {
		const crop = renderCondition(cardRgb, info.width, info.height, condition, `${card.id}:${condition}`);
		// eslint-disable-next-line no-await-in-loop -- engines are sequential CPU workers
		const hashResult = hashEngine.scan(crop, 315, 439);
		// eslint-disable-next-line no-await-in-loop -- see above
		const ocrResult = await ocrEngine.scan(crop, 315, 439);
		// eslint-disable-next-line no-await-in-loop -- see above
		const mobilenetResult = await mobilenetEngine.scan(crop, 315, 439);
		samples.push({
			cardId: card.id,
			name: card.name,
			split: card.split,
			condition,
			results: {
				hash: {
					cardId: hashResult.card?.id,
					distance: hashResult.distance,
					margin: hashResult.margin,
					timeMs: hashResult.timeMs,
				},
				ocr: {
					cardId: ocrResult.card?.id,
					score: ocrResult.score,
					text: ocrResult.text.trim(),
					timeMs: ocrResult.timeMs,
				},
				mobilenet: {
					cardId: mobilenetResult.card?.id,
					score: mobilenetResult.score,
					margin: mobilenetResult.margin,
					timeMs: mobilenetResult.timeMs,
				},
			},
		});
	}
	console.log(`${String(cardPosition + 1).padStart(2, '0')}/${cards.length} ${card.name}`);
}
await ocrEngine.close();

const engines = ['hash', 'ocr', 'mobilenet'];
const splitNames = ['tune', 'test'];

function summarize(samplesSubset, predictor) {
	const byCondition = {};
	for (const condition of conditionNames) {
		const conditionSamples = samplesSubset.filter(sample => sample.condition === condition);
		const correct = conditionSamples.filter(sample => predictor(sample).cardId === sample.cardId).length;
		byCondition[condition] = conditionSamples.length === 0 ? 0 : correct / conditionSamples.length;
	}
	const correct = samplesSubset.filter(sample => predictor(sample).cardId === sample.cardId).length;
	const totalTime = samplesSubset.reduce((sum, sample) => sum + predictor(sample).timeMs, 0);

	return {
		accuracy: samplesSubset.length === 0 ? 0 : correct / samplesSubset.length,
		byCondition,
		averageTimeMs: samplesSubset.length === 0 ? 0 : totalTime / samplesSubset.length,
	};
}

function enginePredictor(engine) {
	return sample => {
		const result = sample.results[engine];

		return { cardId: result.cardId, timeMs: result.timeMs };
	};
}

const rawSummary = {};
for (const split of splitNames) {
	const subset = samples.filter(sample => sample.split === split);
	rawSummary[split] = {};
	for (const engine of engines) {
		rawSummary[split][engine] = summarize(subset, enginePredictor(engine));
	}
}

const ocrGrid = [2];
for (let threshold = 0.3; threshold <= 0.951; threshold += 0.05) {
	ocrGrid.push(Number(threshold.toFixed(2)));
}

function hybridPredictor(parameters) {
	return sample => {
		const { hash, ocr, mobilenet } = sample.results;
		if (hash.distance <= parameters.hashMax && hash.margin >= parameters.hashMargin) {
			return { cardId: hash.cardId, engine: 'hash', timeMs: hash.timeMs };
		}
		if (ocr.score >= parameters.ocrMin && ocr.cardId !== undefined) {
			return { cardId: ocr.cardId, engine: 'ocr', timeMs: hash.timeMs + ocr.timeMs };
		}

		return {
			cardId: mobilenet.cardId,
			engine: 'mobilenet',
			timeMs: hash.timeMs + ocr.timeMs + mobilenet.timeMs,
		};
	};
}

const tuneSamples = samples.filter(sample => sample.split === 'tune');
let bestParameters;
let bestTuneAccuracy = -1;
let bestTuneTime = Number.POSITIVE_INFINITY;
for (const ocrMin of ocrGrid) {
	const parameters = { hashMax: HASH_MAX_DISTANCE, hashMargin: HASH_MIN_MARGIN, ocrMin };
	const predictor = hybridPredictor(parameters);
	let correct = 0;
	let totalTime = 0;
	for (const sample of tuneSamples) {
		const prediction = predictor(sample);
		if (prediction.cardId === sample.cardId) {
			correct++;
		}
		totalTime += prediction.timeMs;
	}
	const accuracy = tuneSamples.length === 0 ? 0 : correct / tuneSamples.length;
	const averageTime = tuneSamples.length === 0 ? 0 : totalTime / tuneSamples.length;
	if (accuracy > bestTuneAccuracy || (accuracy === bestTuneAccuracy && averageTime < bestTuneTime)) {
		bestTuneAccuracy = accuracy;
		bestTuneTime = averageTime;
		bestParameters = parameters;
	}
}

const hybrid = {};
for (const split of splitNames) {
	const subset = samples.filter(sample => sample.split === split);
	hybrid[split] = summarize(subset, hybridPredictor(bestParameters));
}

const summary = {
	generatedAt: new Date().toISOString(),
	catalogSize: cards.length,
	conditions: conditionNames,
	splits: Object.fromEntries(
		splitNames.map(split => [split, cards.filter(card => card.split === split).length])
	),
	thresholds: bestParameters,
	raw: rawSummary,
	hybrid,
};

function formatPercent(value) {
	return `${(value * 100).toFixed(1)}%`;
}

function printTable(title, summaries) {
	console.log(`\n${title}`);
	const header = ['Engine', ...conditionNames, 'Overall', 'Avg ms'];
	console.log(`| ${header.join(' | ')} |`);
	console.log(`| ${header.map(() => '---').join(' | ')} |`);
	for (const [engine, result] of Object.entries(summaries)) {
		const cells = [
			engine,
			...conditionNames.map(condition => formatPercent(result.byCondition[condition] ?? 0)),
			formatPercent(result.accuracy),
			result.averageTimeMs.toFixed(1),
		];
		console.log(`| ${cells.join(' | ')} |`);
	}
}

printTable('Tune split (threshold search)', {
	...rawSummary.tune,
	hybrid: hybrid.tune,
});
printTable('Test split (held-out cards)', {
	...rawSummary.test,
	hybrid: hybrid.test,
});
console.log('\nBest hybrid thresholds:', JSON.stringify(bestParameters));
console.log(
	'Hybrid engine usage on test:',
	JSON.stringify(
		conditionNames.map(condition => {
			const subset = samples.filter(sample => sample.split === 'test' && sample.condition === condition);
			const counts = { hash: 0, ocr: 0, mobilenet: 0 };
			const predictor = hybridPredictor(bestParameters);
			for (const sample of subset) {
				counts[predictor(sample).engine]++;
			}

			return { condition, counts };
		})
	)
);

await writeFile(OUTPUT_PATH, `${JSON.stringify({ ...summary, samples }, undefined, '\t')}\n`);
console.log(`\nWrote evaluation details to ${path.relative(ROOT, OUTPUT_PATH)}`);
