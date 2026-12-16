import { catalog, getMoxfieldIndex, index, resolveCardDetails, scanCanvas } from './browser/engines.js';
import { CARD_HEIGHT, CARD_WIDTH } from './shared/regions.js';

const video = document.querySelector('#video');
const previewCanvas = document.querySelector('#preview');
const previewContext = previewCanvas.getContext('2d');
const stage = document.querySelector('#stage');
const guide = document.querySelector('#guide');
const guideLabel = document.querySelector('#guide-label');
const selectionElement = document.querySelector('#selection');
const placeholder = document.querySelector('#placeholder');
const uploadPreview = document.querySelector('#upload-preview');
const startButton = document.querySelector('#start-camera');
const stopButton = document.querySelector('#stop-camera');
const rotateLeftButton = document.querySelector('#rotate-left');
const rotateRightButton = document.querySelector('#rotate-right');
const rotationLabel = document.querySelector('#rotation-label');
const modeSelect = document.querySelector('#mode');
const fileInput = document.querySelector('#file-input');
const statusElement = document.querySelector('#status');
const catalogChip = document.querySelector('#catalog-chip');
const resultEmpty = document.querySelector('#result-empty');
const resultPanel = document.querySelector('#result');
const resultImage = document.querySelector('#result-image');
const resultEngine = document.querySelector('#result-engine');
const resultName = document.querySelector('#result-name');
const resultPrint = document.querySelector('#result-print');
const resultConfidence = document.querySelector('#result-confidence');
const resultTime = document.querySelector('#result-time');
const resumeButton = document.querySelector('#resume-camera');
const lockNote = document.querySelector('#lock-note');
const traceElement = document.querySelector('#trace');
const metricsSummary = document.querySelector('#metrics-summary');
const scanLogElement = document.querySelector('#scan-log');
const exportLogsButton = document.querySelector('#export-logs');
const clearLogsButton = document.querySelector('#clear-logs');

const cropCanvas = document.createElement('canvas');
cropCanvas.width = CARD_WIDTH;
cropCanvas.height = CARD_HEIGHT;
const cropContext = cropCanvas.getContext('2d', { willReadFrequently: true });
cropContext.imageSmoothingEnabled = true;
cropContext.imageSmoothingQuality = 'high';

const ENGINE_LABELS = { hash: 'Hash DCT', mobilenet: 'MobileNetV2', ocr: 'OCR' };
const ENGINE_NAMES = ['hash', 'ocr', 'mobilenet'];
const cardAspect = CARD_WIDTH / CARD_HEIGHT;
const MAX_LOGS = 1000;
const STABLE_REQUIRED = 2;

const sessionStartedAt = new Date().toISOString();
const logs = [];
const metrics = {
	byDecision: { hash: 0, mobilenet: 0, none: 0, ocr: 0 },
	byMode: {},
	bySource: {},
	engines: {
		hash: newEngineMetrics(),
		mobilenet: newEngineMetrics(),
		ocr: newEngineMetrics(),
	},
	scans: 0,
	totalTimeMs: 0,
};

let stream;
let isCameraActive = false;
let isScanning = false;
let isLocked = false;
let isSelecting = false;
let selectionStart;
let scanTimer;
let previewFrame;
let stableCandidate;
let guideRect = { height: 1, width: 1, x: 0, y: 0 };
let uploadedImage;
let uploadedUrl;
let resultRenderToken = 0;
let rotationDegrees = Number.parseInt(localStorage.getItem('poc-rotation') ?? '0', 10) || 0;
rotationDegrees = ((rotationDegrees % 360) + 360) % 360;

function newEngineMetrics() {
	return { accepted: 0, calls: 0, fallback: 0, maxMs: 0, minMs: null, rejected: 0, totalMs: 0 };
}

function round(value, digits = 2) {
	const factor = 10 ** digits;

	return Math.round(value * factor) / factor;
}

function setStatus(message, kind = '') {
	statusElement.textContent = message;
	statusElement.dataset['kind'] = kind;
}

function snapshotMetrics() {
	return {
		byDecision: { ...metrics.byDecision },
		byMode: { ...metrics.byMode },
		bySource: { ...metrics.bySource },
		engines: Object.fromEntries(
			Object.entries(metrics.engines).map(([engine, value]) => [
				engine,
				{
					...value,
					averageMs: value.calls === 0 ? null : round(value.totalMs / value.calls),
				},
			])
		),
		scans: metrics.scans,
		sessionStartedAt,
		totalTimeMs: round(metrics.totalTimeMs),
	};
}

function renderMetrics() {
	const rows = [
		['Escaneos', String(metrics.scans)],
		[
			'Decisiones',
			`hash ${metrics.byDecision['hash']} · ocr ${metrics.byDecision['ocr']} · mobilenet ${metrics.byDecision['mobilenet']} · vacío ${metrics.byDecision['none']}`,
		],
		['Tiempo medio', metrics.scans === 0 ? '—' : `${(metrics.totalTimeMs / metrics.scans).toFixed(1)} ms`],
		['Catálogo activo', `${catalog.length} cartas`],
		...ENGINE_NAMES.map(engine => {
			const value = metrics.engines[engine];
			const label = ENGINE_LABELS[engine];
			if (value.calls === 0) {
				return [label, 'sin llamadas'];
			}
			const average = value.totalMs / value.calls;

			return [
				label,
				`${value.calls} llam. · media ${average.toFixed(1)} ms · máx ${value.maxMs.toFixed(1)} ms · ok ${value.accepted} · fallback ${value.fallback} · rej. ${value.rejected}`,
			];
		}),
	];

	metricsSummary.replaceChildren();
	for (const [label, value] of rows) {
		const wrapper = document.createElement('div');
		const term = document.createElement('dt');
		const description = document.createElement('dd');
		term.textContent = label;
		description.textContent = value;
		wrapper.append(term, description);
		metricsSummary.append(wrapper);
	}
}

function renderLogs() {
	if (logs.length === 0) {
		scanLogElement.textContent = 'Sin eventos todavía.';

		return;
	}
	const lines = logs
		.slice(-80)
		.toReversed()
		.map(event => {
			const time = event.timestamp.slice(11, 23);
			if (event.type === 'scan') {
				const cardLabel =
					event.card === null
						? 'sin carta'
						: `${event.card.name} [${event.card.set.toUpperCase()} #${event.card.collectorNumber}]`;
				const traceLabel = event.trace
					.map(step => `${step.engine}:${step.status} ${step.timeMs}ms`)
					.join(' | ');

				return `${time} [${event.source}/${event.mode}] ${cardLabel} ← ${event.engineUsed ?? 'none'} · ${event.totalMs} ms · ${event.confidence} · ${traceLabel}`;
			}

			return `${time} [${event.type}] ${event.message ?? ''}${event.detail === undefined ? '' : ` · ${event.detail}`}`;
		})
		.join('\n');
	scanLogElement.textContent = lines;
}

function appendLog(event) {
	logs.push(event);
	if (logs.length > MAX_LOGS) {
		logs.shift();
	}
	renderLogs();
}

function logEvent(type, message, detail) {
	const event = {
		detail,
		message,
		timestamp: new Date().toISOString(),
		type,
	};
	appendLog(event);
	if (type === 'scan-error') {
		console.error(`[scanner] ${message}`, event);
	} else {
		console.info(`[scanner] ${message}`, event);
	}
}

function recordScan(source, mode, result) {
	const event = {
		card:
			result.card === undefined
				? null
				: {
						collectorNumber: result.card.collectorNumber,
						id: result.card.id,
						name: result.card.name,
						set: result.card.set,
					},
		confidence: result.confidence,
		engineUsed: result.card === undefined ? null : result.engineUsed,
		mode,
		source,
		timestamp: new Date().toISOString(),
		totalMs: round(result.timeMs),
		trace: result.trace.map(step => ({
			card: step.card === undefined ? null : step.card.name,
			detail: step.detail,
			engine: step.engine,
			status: step.status,
			timeMs: round(step.timeMs),
		})),
		type: 'scan',
	};

	metrics.scans++;
	metrics.byMode[mode] = (metrics.byMode[mode] ?? 0) + 1;
	metrics.bySource[source] = (metrics.bySource[source] ?? 0) + 1;
	metrics.totalTimeMs += result.timeMs;
	const decision = event.engineUsed ?? 'none';
	metrics.byDecision[decision] = (metrics.byDecision[decision] ?? 0) + 1;
	for (const step of result.trace) {
		const engineMetrics = metrics.engines[step.engine];
		if (engineMetrics === undefined) {
			continue;
		}
		engineMetrics.calls++;
		engineMetrics.totalMs += step.timeMs;
		engineMetrics.minMs =
			engineMetrics.minMs === null ? step.timeMs : Math.min(engineMetrics.minMs, step.timeMs);
		engineMetrics.maxMs = Math.max(engineMetrics.maxMs, step.timeMs);
		if (step.status in engineMetrics) {
			engineMetrics[step.status]++;
		}
	}

	appendLog(event);
	console.info(
		`[scanner] ${source}/${mode} → ${event.card === null ? 'sin carta' : `${event.card.name} [${event.card.set} #${event.card.collectorNumber}]`} · ${event.engineUsed ?? 'none'} · ${event.totalMs} ms · ${event.confidence}`,
		event
	);
	renderMetrics();
}

function resetMetrics() {
	metrics.scans = 0;
	metrics.totalTimeMs = 0;
	metrics.byMode = {};
	metrics.bySource = {};
	metrics.byDecision = { hash: 0, mobilenet: 0, none: 0, ocr: 0 };
	for (const engine of ENGINE_NAMES) {
		metrics.engines[engine] = newEngineMetrics();
	}
	logs.length = 0;
	renderMetrics();
	renderLogs();
	console.info('[scanner] session metrics and logs reset');
}

function exportLogs() {
	const payload = {
		catalog: { count: catalog.length, names: catalog.map(card => card.name) },
		exportedAt: new Date().toISOString(),
		logs,
		metrics: snapshotMetrics(),
	};
	const blob = new Blob([JSON.stringify(payload, undefined, 2)], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = `scanner-logs-${new Date().toISOString().replaceAll(':', '-')}.json`;
	anchor.click();
	URL.revokeObjectURL(url);
	console.info('[scanner] logs exported', { events: logs.length });
}

function updateRotationLabel() {
	rotationLabel.textContent = `${rotationDegrees}°`;
}

function rotatedVideoSize() {
	const isQuarterTurn = rotationDegrees % 180 !== 0;

	return isQuarterTurn
		? { height: video.videoWidth, width: video.videoHeight }
		: { height: video.videoHeight, width: video.videoWidth };
}

function resizeStageForRotation() {
	if (!isCameraActive || video.videoWidth === 0 || video.videoHeight === 0) {
		return;
	}
	const size = rotatedVideoSize();
	stage.style.aspectRatio = `${size.width} / ${size.height}`;
}

function renderPreview() {
	if (!isCameraActive || video.videoWidth === 0 || video.videoHeight === 0) {
		return;
	}
	const size = rotatedVideoSize();
	if (previewCanvas.width !== size.width || previewCanvas.height !== size.height) {
		previewCanvas.width = size.width;
		previewCanvas.height = size.height;
	}
	previewContext.clearRect(0, 0, size.width, size.height);
	previewContext.save();
	previewContext.translate(size.width / 2, size.height / 2);
	previewContext.rotate((rotationDegrees * Math.PI) / 180);
	previewContext.drawImage(video, -video.videoWidth / 2, -video.videoHeight / 2, video.videoWidth, video.videoHeight);
	previewContext.restore();
}

function previewLoop() {
	if (!isCameraActive) {
		return;
	}
	renderPreview();
	previewFrame = requestAnimationFrame(previewLoop);
}

function setRotation(nextRotation) {
	rotationDegrees = ((nextRotation % 360) + 360) % 360;
	localStorage.setItem('poc-rotation', String(rotationDegrees));
	updateRotationLabel();
	if (isCameraActive) {
		resizeStageForRotation();
		renderPreview();
		layoutGuide();
		resetScanState('Buscando carta… manténla dentro de la guía');
		scheduleCameraLoop();
	}
	logEvent('rotation', `Rotación de cámara: ${rotationDegrees}°`);
}

function layoutGuide() {
	if (!isCameraActive) {
		return;
	}
	const aspect =
		previewCanvas.width > 0 && previewCanvas.height > 0
			? previewCanvas.width / previewCanvas.height
			: 16 / 9;
	let heightFraction = 0.82;
	let widthFraction = (heightFraction * cardAspect) / aspect;
	if (widthFraction > 0.82) {
		widthFraction = 0.82;
		heightFraction = (widthFraction * aspect) / cardAspect;
	}
	guideRect = {
		height: heightFraction,
		width: widthFraction,
		x: (1 - widthFraction) / 2,
		y: (1 - heightFraction) / 2,
	};
	guide.style.left = `${guideRect.x * 100}%`;
	guide.style.top = `${guideRect.y * 100}%`;
	guide.style.width = `${guideRect.width * 100}%`;
	guide.style.height = `${guideRect.height * 100}%`;
}

function drawVideoCrop() {
	renderPreview();
	const sourceX = guideRect.x * previewCanvas.width;
	const sourceY = guideRect.y * previewCanvas.height;
	const sourceWidth = guideRect.width * previewCanvas.width;
	const sourceHeight = guideRect.height * previewCanvas.height;
	cropContext.drawImage(previewCanvas, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, CARD_WIDTH, CARD_HEIGHT);
}

function canvasPointFromEvent(event) {
	const bounds = previewCanvas.getBoundingClientRect();

	return {
		x: ((event.clientX - bounds.left) / bounds.width) * previewCanvas.width,
		y: ((event.clientY - bounds.top) / bounds.height) * previewCanvas.height,
	};
}

function selectionBounds(start, current) {
	const left = Math.min(start.x, current.x);
	const top = Math.min(start.y, current.y);
	const right = Math.max(start.x, current.x);
	const bottom = Math.max(start.y, current.y);

	return { height: bottom - top, left, top, width: right - left };
}

function showSelection(bounds) {
	selectionElement.hidden = false;
	selectionElement.style.left = `${(bounds.left / previewCanvas.width) * 100}%`;
	selectionElement.style.top = `${(bounds.top / previewCanvas.height) * 100}%`;
	selectionElement.style.width = `${(bounds.width / previewCanvas.width) * 100}%`;
	selectionElement.style.height = `${(bounds.height / previewCanvas.height) * 100}%`;
}

function hideSelection() {
	selectionElement.hidden = true;
}

function clampedSelectionRect(start, current) {
	let bounds = selectionBounds(start, current);
	if (bounds.width < 20 || bounds.height < 20) {
		const guideWidth = Math.max(60, guideRect.width * previewCanvas.width);
		const guideHeight = Math.max(84, guideRect.height * previewCanvas.height);
		bounds = {
			height: guideHeight,
			left: start.x - guideWidth / 2,
			top: start.y - guideHeight / 2,
			width: guideWidth,
		};
	}
	const left = Math.max(0, Math.min(previewCanvas.width - 20, bounds.left));
	const top = Math.max(0, Math.min(previewCanvas.height - 20, bounds.top));
	const width = Math.max(20, Math.min(previewCanvas.width - left, bounds.width));
	const height = Math.max(20, Math.min(previewCanvas.height - top, bounds.height));

	return { height, left, top, width };
}

function drawSelectedRegion(rect) {
	renderPreview();
	cropContext.drawImage(
		previewCanvas,
		rect.left,
		rect.top,
		rect.width,
		rect.height,
		0,
		0,
		CARD_WIDTH,
		CARD_HEIGHT
	);
}

async function scanSelectedRegion(rect) {
	for (let attempt = 0; attempt < 50 && isScanning; attempt++) {
		// Espera a que termine el escaneo automático en curso antes de reemplazarlo.
		// eslint-disable-next-line no-await-in-loop
		await new Promise(resolve => setTimeout(resolve, 20));
	}
	clearTimeout(scanTimer);
	resetScanState('Analizando la zona seleccionada…');
	drawSelectedRegion(rect);
	setStatus('Analizando la zona seleccionada…');
	await scanCurrentCanvas('region');
}

function drawUploadedImage(image) {
	const sourceWidth = image.naturalWidth || image.width;
	const sourceHeight = image.naturalHeight || image.height;
	const sourceAspect = sourceWidth / sourceHeight;
	let sx = 0;
	let sy = 0;
	let sw = sourceWidth;
	let sh = sourceHeight;
	if (sourceAspect > cardAspect) {
		sw = sourceHeight * cardAspect;
		sx = (sourceWidth - sw) / 2;
	} else if (sourceAspect < cardAspect) {
		sh = sourceWidth / cardAspect;
		sy = (sourceHeight - sh) / 2;
	}
	cropContext.drawImage(image, sx, sy, sw, sh, 0, 0, CARD_WIDTH, CARD_HEIGHT);
}

function renderTrace(trace) {
	traceElement.replaceChildren();
	for (const step of trace) {
		const item = document.createElement('li');
		item.dataset['status'] = step.status;
		const head = document.createElement('div');
		head.className = 'trace-head';
		const label = document.createElement('strong');
		label.textContent = ENGINE_LABELS[step.engine] ?? step.engine;
		const timing = document.createElement('span');
		timing.className = 'trace-detail';
		timing.textContent = `${step.timeMs.toFixed(1)} ms`;
		head.append(label, timing);

		const cardLine = document.createElement('div');
		cardLine.className = 'trace-card';
		cardLine.textContent = step.card === undefined ? 'Sin candidato' : `→ ${step.card.name}`;
		const detail = document.createElement('div');
		detail.className = 'trace-detail';
		detail.textContent = step.detail;

		item.append(head, cardLine, detail);
		traceElement.append(item);
	}
}

function formatPrint(card) {
	const parts = [];
	if (card.set) {
		parts.push(card.set.toUpperCase());
	}
	if (card.collectorNumber) {
		parts.push(`#${card.collectorNumber}`);
	}
	if (card.setName) {
		parts.push(card.setName);
	}

	return parts.length === 0 ? 'Resolviendo impresión…' : parts.join(' · ');
}

function showSearchingState(message = 'Buscando carta… manténla dentro de la guía') {
	if (isLocked) {
		return;
	}
	resultRenderToken++;
	resultPanel.hidden = true;
	resultEmpty.hidden = false;
	resultEmpty.dataset['state'] = 'searching';
	resultEmpty.textContent = message;
	lockNote.hidden = true;
}

function resetScanState(message = 'Activa la cámara y coloca una carta dentro de la guía.') {
	isLocked = false;
	stableCandidate = undefined;
	guide.dataset['locked'] = 'false';
	guideLabel.textContent = 'Alinea la carta';
	resumeButton.hidden = true;
	lockNote.hidden = true;
	resultPanel.dataset['locked'] = 'false';
	resultRenderToken++;
	resultPanel.hidden = true;
	resultEmpty.hidden = false;
	resultEmpty.dataset['state'] = '';
	resultEmpty.textContent = message;
}

function renderResult(result) {
	renderTrace(result.trace);
	const token = ++resultRenderToken;
	lockNote.hidden = true;
	if (result.card === undefined) {
		resultPanel.hidden = true;
		resultEmpty.hidden = false;
		resultEmpty.dataset['state'] = '';
		resultEmpty.textContent = 'Sin lectura fiable.';
		setStatus('Sin lectura fiable; recoloca la carta e inténtalo de nuevo.');

		return;
	}
	resultEmpty.hidden = true;
	resultPanel.hidden = false;
	if (result.card.imageUrl) {
		resultImage.src = result.card.imageUrl;
	} else {
		resultImage.removeAttribute('src');
	}
	resultImage.alt = result.card.name;
	resultEngine.textContent = ENGINE_LABELS[result.engineUsed] ?? result.engineUsed;
	resultEngine.dataset['engine'] = result.engineUsed;
	resultName.textContent = result.card.name;
	resultPrint.textContent = formatPrint(result.card);
	resultConfidence.textContent = result.confidence;
	resultTime.textContent = `${result.timeMs.toFixed(1)} ms en total`;
	setStatus(`Leído: ${result.card.name} (${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed})`, 'ok');
	if (!result.card.imageUrl) {
		void resolveCardDetails(result.card)
			.then(resolved => {
				if (token !== resultRenderToken) {
					return;
				}
				if (resolved.imageUrl) {
					resultImage.src = resolved.imageUrl;
				}
				resultImage.alt = resolved.name;
				resultName.textContent = resolved.name;
				resultPrint.textContent = formatPrint(resolved);
			})
			.catch(error => {
				if (token === resultRenderToken) {
					resultPrint.textContent = 'No se pudo cargar la ficha en Scryfall';
				}
				console.warn('[scanner] no se pudo resolver la carta en Scryfall', error);
			});
	}
}

function handleCameraResult(result) {
	const accepted =
		result.card !== undefined && result.trace.some(step => step.status === 'accepted');
	if (!accepted) {
		stableCandidate = undefined;
		showSearchingState();
		setStatus('Buscando carta… manténla dentro de la guía');

		return;
	}
	const key = result.card.name.toLowerCase();
	if (stableCandidate?.key === key) {
		stableCandidate.count++;
	} else {
		stableCandidate = { count: 1, key, result };
	}
	if (stableCandidate.count < STABLE_REQUIRED) {
		const message = `Estabilizando lectura… (${stableCandidate.count}/${STABLE_REQUIRED})`;
		showSearchingState(message);
		setStatus(message);

		return;
	}
	isLocked = true;
	stableCandidate = undefined;
	clearTimeout(scanTimer);
	guide.dataset['locked'] = 'true';
	guideLabel.textContent = 'Carta detectada';
	renderResult(result);
	resultPanel.dataset['locked'] = 'true';
	resumeButton.hidden = false;
	lockNote.hidden = false;
	lockNote.textContent = `Lectura estable en ${STABLE_REQUIRED} escaneos consecutivos. Pulsa “Escanear otra” para seguir.`;
	logEvent('lock', `Carta bloqueada: ${result.card.name}`, `${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed} · ${result.confidence}`);
}

async function scanCurrentCanvas(source) {
	if (isScanning || (isLocked && source === 'camera')) {
		return;
	}
	isScanning = true;
	try {
		const mode = modeSelect.value;
		const result = await scanCanvas(cropCanvas, mode, message => {
			if (!isLocked) {
				setStatus(message);
			}
		});
		recordScan(source, mode, result);
		if (source === 'upload') {
			renderResult(result);
			resultPanel.dataset['locked'] = result.card === undefined ? 'false' : 'true';

			return;
		}
		if (source === 'region') {
			const accepted = result.card !== undefined && result.trace.some(step => step.status === 'accepted');
			if (accepted) {
				isLocked = true;
				guide.dataset['locked'] = 'true';
				guideLabel.textContent = 'Carta detectada';
				renderResult(result);
				resultPanel.dataset['locked'] = 'true';
				resumeButton.hidden = false;
				lockNote.hidden = false;
				lockNote.textContent =
					'Lectura de la zona seleccionada. Selecciona otra zona o pulsa “Escanear otra” para volver a la guía.';
				logEvent(
					'lock',
					`Carta bloqueada en zona: ${result.card.name}`,
					`${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed} · ${result.confidence}`
				);
			} else {
				isLocked = false;
				guide.dataset['locked'] = 'false';
				guideLabel.textContent = 'Selecciona una zona';
				resultRenderToken++;
				resultPanel.hidden = true;
				resultEmpty.hidden = false;
				resultEmpty.dataset['state'] = '';
				resultEmpty.textContent = 'Sin lectura fiable en esa zona. Selecciona otra zona o pulsa “Escanear otra”.';
				resumeButton.hidden = false;
				lockNote.hidden = true;
				setStatus('Sin lectura fiable en esa zona.');
			}

			return;
		}
		handleCameraResult(result);
	} catch (error) {
		console.error(error);
		setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`, 'error');
		logEvent('scan-error', 'Error durante el escaneo', error instanceof Error ? error.message : String(error));
	} finally {
		isScanning = false;
	}
}

function scheduleCameraLoop() {
	if (!isCameraActive || isLocked) {
		return;
	}
	clearTimeout(scanTimer);
	scanTimer = setTimeout(async () => {
		if (!isCameraActive || isLocked) {
			return;
		}
		if (!isScanning) {
			drawVideoCrop();
			await scanCurrentCanvas('camera');
		}
		scheduleCameraLoop();
	}, 220);
}

function resumeScanning() {
	if (!isCameraActive) {
		return;
	}
	isSelecting = false;
	hideSelection();
	resetScanState('Buscando carta… manténla dentro de la guía');
	setStatus('Buscando carta… manténla dentro de la guía');
	logEvent('resume', 'Reanudando búsqueda');
	scheduleCameraLoop();
}

async function openCameraStream() {
	const baseVideo = { height: { ideal: 720 }, width: { ideal: 1280 } };
	const attempts = [
		{ audio: false, video: { ...baseVideo, facingMode: { exact: 'environment' } } },
		{ audio: false, video: { ...baseVideo, facingMode: { ideal: 'environment' } } },
		{ audio: false, video: baseVideo },
	];
	let lastError;
	for (const constraints of attempts) {
		try {
			// eslint-disable-next-line no-await-in-loop -- fallback constraints are tried in order
			return await navigator.mediaDevices.getUserMedia(constraints);
		} catch (error) {
			lastError = error;
			if (error instanceof DOMException && error.name === 'NotAllowedError') {
				throw error;
			}
		}
	}
	throw lastError ?? new Error('No se encontró ninguna cámara');
}

async function startCamera() {
	clearTimeout(scanTimer);
	if (uploadedUrl !== undefined) {
		URL.revokeObjectURL(uploadedUrl);
		uploadedUrl = undefined;
		uploadedImage = undefined;
	}
	uploadPreview.hidden = true;
	uploadPreview.removeAttribute('src');
	placeholder.hidden = false;
	placeholder.querySelector('strong').textContent = 'Solicitando cámara…';
	placeholder.querySelector('span').textContent = 'Acepta el permiso del navegador.';
	setStatus('Solicitando cámara…');

	try {
		stream = await openCameraStream();
		video.srcObject = stream;
		await video.play();
		const videoTrack = stream.getVideoTracks()[0];
		const facingMode = videoTrack?.getSettings().facingMode ?? 'unknown';
		isCameraActive = true;
		stage.dataset['camera'] = 'true';
		video.style.display = 'none';
		previewCanvas.hidden = false;
		guide.hidden = false;
		placeholder.hidden = true;
		resizeStageForRotation();
		renderPreview();
		layoutGuide();
		resetScanState('Buscando carta… manténla dentro de la guía');
		previewFrame = requestAnimationFrame(previewLoop);
		startButton.disabled = true;
		stopButton.disabled = false;
		rotateLeftButton.disabled = false;
		rotateRightButton.disabled = false;
		setStatus(
			facingMode === 'user'
				? 'Cámara frontal activa. Si se ve en espejo, usa la cámara trasera.'
				: 'Cámara activa. Alinea la carta dentro de la guía. Si sale girada, usa Girar.',
			facingMode === 'user' ? '' : 'ok'
		);
		logEvent('camera', 'Cámara activa', `facingMode=${facingMode} · rotación=${rotationDegrees}°`);
		scheduleCameraLoop();
	} catch (error) {
		isCameraActive = false;
		stage.dataset['camera'] = 'false';
		stopButton.disabled = true;
		startButton.disabled = false;
		rotateLeftButton.disabled = true;
		rotateRightButton.disabled = true;
		previewCanvas.hidden = true;
		video.style.display = 'none';
		placeholder.hidden = false;
		placeholder.querySelector('strong').textContent = 'No se pudo abrir la cámara';
		placeholder.querySelector('span').textContent =
			error instanceof DOMException && error.name === 'NotAllowedError'
				? 'Permiso denegado. Puedes usar “Probar con imagen”.'
				: 'Puedes usar “Probar con imagen” como alternativa.';
		setStatus('No se pudo abrir la cámara.', 'error');
		logEvent('camera-error', 'No se pudo abrir la cámara', error instanceof Error ? error.message : String(error));
	}
}

function stopCamera() {
	isCameraActive = false;
	isSelecting = false;
	hideSelection();
	stage.dataset['camera'] = 'false';
	clearTimeout(scanTimer);
	cancelAnimationFrame(previewFrame);
	if (stream !== undefined) {
		for (const track of stream.getTracks()) {
			track.stop();
		}
		stream = undefined;
	}
	video.srcObject = undefined;
	video.style.display = 'none';
	previewCanvas.hidden = true;
	guide.hidden = true;
	resetScanState('Cámara detenida. Activa la cámara o carga una imagen de carta.');
	startButton.disabled = false;
	stopButton.disabled = true;
	rotateLeftButton.disabled = true;
	rotateRightButton.disabled = true;
	if (uploadPreview.hidden) {
		placeholder.hidden = false;
		placeholder.querySelector('strong').textContent = 'La cámara está apagada';
		placeholder.querySelector('span').textContent =
			'Activa la cámara o carga una imagen de carta para probar el pipeline.';
	}
	setStatus('Cámara detenida.');
}

startButton.addEventListener('click', () => {
	void startCamera();
});
stopButton.addEventListener('click', stopCamera);
resumeButton.addEventListener('click', resumeScanning);
rotateLeftButton.addEventListener('click', () => setRotation(rotationDegrees - 90));
rotateRightButton.addEventListener('click', () => setRotation(rotationDegrees + 90));
window.addEventListener('resize', layoutGuide);

previewCanvas.addEventListener('pointerdown', event => {
	if (!isCameraActive) {
		return;
	}
	event.preventDefault();
	previewCanvas.setPointerCapture(event.pointerId);
	selectionStart = canvasPointFromEvent(event);
	isSelecting = true;
	clearTimeout(scanTimer);
	showSelection(selectionBounds(selectionStart, selectionStart));
	setStatus('Arrastra para marcar la carta o suelta para usar esta zona…');
});

previewCanvas.addEventListener('pointermove', event => {
	if (!isSelecting || selectionStart === undefined) {
		return;
	}
	showSelection(selectionBounds(selectionStart, canvasPointFromEvent(event)));
});

previewCanvas.addEventListener('pointerup', event => {
	if (!isSelecting || selectionStart === undefined) {
		return;
	}
	isSelecting = false;
	const rect = clampedSelectionRect(selectionStart, canvasPointFromEvent(event));
	selectionStart = undefined;
	hideSelection();
	void scanSelectedRegion(rect);
});

previewCanvas.addEventListener('pointercancel', () => {
	if (!isSelecting) {
		return;
	}
	isSelecting = false;
	selectionStart = undefined;
	hideSelection();
	scheduleCameraLoop();
});

fileInput.addEventListener('change', async event => {
	const file = event.target.files?.[0];
	if (file === undefined) {
		return;
	}
	stopCamera();
	if (uploadedUrl !== undefined) {
		URL.revokeObjectURL(uploadedUrl);
	}
	uploadedUrl = URL.createObjectURL(file);
	const image = new Image();
	image.src = uploadedUrl;
	try {
		await image.decode();
	} catch {
		setStatus('No se pudo leer la imagen.', 'error');
		logEvent('upload-error', 'No se pudo leer la imagen', file.name);

		return;
	}
	uploadedImage = image;
	stage.style.aspectRatio = `${CARD_WIDTH} / ${CARD_HEIGHT}`;
	guide.hidden = true;
	placeholder.hidden = true;
	uploadPreview.hidden = false;
	uploadPreview.src = uploadedUrl;
	drawUploadedImage(image);
	logEvent('upload', `Imagen cargada: ${file.name}`, `${file.size} bytes`);
	await scanCurrentCanvas('upload');
});

modeSelect.addEventListener('change', async () => {
	if (uploadedImage !== undefined && !uploadPreview.hidden) {
		drawUploadedImage(uploadedImage);
		await scanCurrentCanvas('upload');
	} else if (isCameraActive) {
		resetScanState('Buscando carta… manténla dentro de la guía');
		setStatus('Buscando carta… manténla dentro de la guía');
		scheduleCameraLoop();
	}
});

exportLogsButton.addEventListener('click', exportLogs);
clearLogsButton.addEventListener('click', resetMetrics);

catalogChip.textContent = `Índice Moxfield + demo ${catalog.length} · ${index.mobilenet.dimension}d`;
updateRotationLabel();
renderMetrics();
renderLogs();

void getMoxfieldIndex()
	.then(moxfield => {
		catalogChip.textContent = `Moxfield ${moxfield.nameCount} nombres · ${moxfield.entryCount} hashes`;
		logEvent(
			'index',
			'Índice de Moxfield cargado',
			`${moxfield.nameCount} nombres · ${moxfield.entryCount} hashes · ${moxfield.printingCount} impresiones · build ${moxfield.buildDate.toISOString()} · newestSet=${moxfield.newestSet}`
		);
	})
	.catch(error => {
		logEvent('index-error', 'No se pudo cargar el índice de Moxfield', error instanceof Error ? error.message : String(error));
	});

window.scannerPoc = { catalog, index, logs, metrics, scanCanvas };
