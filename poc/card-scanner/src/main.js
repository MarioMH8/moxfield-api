import { catalog, evaluateHashRegion, getMoxfieldIndex, index, resolveCardDetails, scanCanvas } from './browser/engines.js';
import { CARD_HEIGHT, CARD_WIDTH } from './shared/regions.js';

const app = document.querySelector('#app');
const stage = document.querySelector('#stage');
const video = document.querySelector('#video');
const previewCanvas = document.querySelector('#preview');
const previewContext = previewCanvas.getContext('2d');
const viewCanvas = document.querySelector('#view');
const viewContext = viewCanvas.getContext('2d');
const selectionElement = document.querySelector('#selection');
const selectionLabel = document.querySelector('#selection-label');
const placeholder = document.querySelector('#placeholder');
const startButton = document.querySelector('#start-camera');
const startSidebarButton = document.querySelector('#start-camera-sidebar');
const stopButton = document.querySelector('#stop-camera');
const toolSelectButton = document.querySelector('#tool-select');
const toolPanButton = document.querySelector('#tool-pan');
const zoomInButton = document.querySelector('#zoom-in');
const zoomOutButton = document.querySelector('#zoom-out');
const zoomResetButton = document.querySelector('#zoom-reset');
const zoomLabel = document.querySelector('#zoom-label');
const rotateLeftButton = document.querySelector('#rotate-left');
const rotateRightButton = document.querySelector('#rotate-right');
const modeSelect = document.querySelector('#mode');
const fileInputs = document.querySelectorAll('#file-input, #file-input-sidebar');
const statusElement = document.querySelector('#status');
const catalogChip = document.querySelector('#catalog-chip');
const sidebar = document.querySelector('#sidebar');
const toggleSidebarButton = document.querySelector('#toggle-sidebar');
const resultEmpty = document.querySelector('#result-empty');
const resultPanel = document.querySelector('#result');
const resultImage = document.querySelector('#result-image');
const resultEngine = document.querySelector('#result-engine');
const resultName = document.querySelector('#result-name');
const resultPrint = document.querySelector('#result-print');
const resultConfidence = document.querySelector('#result-confidence');
const resultTime = document.querySelector('#result-time');
const historyList = document.querySelector('#history-list');
const clearHistoryButton = document.querySelector('#clear-history');
const cameraDeviceSelect = document.querySelector('#camera-device');
const videoResolutionSelect = document.querySelector('#video-resolution');
const videoFpsSelect = document.querySelector('#video-fps');
const videoFacingSelect = document.querySelector('#video-facing');
const constraintsExactInput = document.querySelector('#constraints-exact');
const hardwareZoomField = document.querySelector('#hw-zoom-field');
const hardwareZoomInput = document.querySelector('#hw-zoom');
const hardwareZoomLabel = document.querySelector('#hw-zoom-label');
const torchField = document.querySelector('#torch-field');
const torchToggle = document.querySelector('#torch-toggle');
const cameraCapabilitiesElement = document.querySelector('#camera-capabilities');
const applyCameraOptionsButton = document.querySelector('#apply-camera-options');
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
const ocrCanvas = document.createElement('canvas');
const ocrContext = ocrCanvas.getContext('2d');
ocrContext.imageSmoothingEnabled = true;
ocrContext.imageSmoothingQuality = 'high';

const ENGINE_LABELS = { hash: 'Hash DCT', mobilenet: 'MobileNetV2', ocr: 'OCR' };
const ENGINE_NAMES = ['hash', 'ocr', 'mobilenet'];
const cardAspect = CARD_WIDTH / CARD_HEIGHT;
const MAX_LOGS = 1000;
const MAX_ZOOM = 5;
const POINT_SCAN_FRACTIONS = [0.16, 0.2, 0.24, 0.29, 0.35, 0.42, 0.5, 0.6, 0.72, 0.86];
const POINT_SCAN_OFFSETS = [
	{ x: 0, y: 0 },
	{ x: -0.12, y: 0 },
	{ x: 0.12, y: 0 },
	{ x: 0, y: -0.12 },
	{ x: 0, y: 0.12 },
];
const RESOLUTION_CONSTRAINTS = {
	'1080p': { height: 1080, width: 1920 },
	'1440p': { height: 1440, width: 2560 },
	'4k': { height: 2160, width: 3840 },
	'720p': { height: 720, width: 1280 },
};

const sessionStartedAt = new Date().toISOString();
const logs = [];
const history = [];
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
let currentVideoTrack;
let hardwareZoomValue = Number.parseFloat(localStorage.getItem('poc-hw-zoom') ?? '1') || 1;
let isCameraActive = false;
let isScanning = false;
let previewFrame;
let uploadedImage;
let uploadedUrl;
let currentResult;
let zoom = 1;
let panX = 0;
let panY = 0;
let activeTool = 'select';
let rotationDegrees = Number.parseInt(localStorage.getItem('poc-rotation') ?? '0', 10) || 0;
rotationDegrees = ((rotationDegrees % 360) + 360) % 360;

const activePointers = new Map();
let pinchState;
let panPointerLast;
let selectionStartSource;
let isSelecting = false;
let selectionSourceRect;
let selectionState = 'selecting';
let selectionText = '';

function newEngineMetrics() {
	return { accepted: 0, calls: 0, fallback: 0, maxMs: 0, minMs: null, rejected: 0, totalMs: 0 };
}

function round(value, digits = 2) {
	const factor = 10 ** digits;

	return Math.round(value * factor) / factor;
}

function clamp(value, minimum, maximum) {
	return Math.min(maximum, Math.max(minimum, value));
}

function setStatus(message, kind = '') {
	statusElement.textContent = message;
	statusElement.dataset['kind'] = kind;
}

function updateZoomLabel() {
	zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
}

function hasViewContent() {
	return isCameraActive || uploadedImage !== undefined;
}

function updateToolbarState() {
	const interactive = hasViewContent();
	const panAvailable = interactive;
	for (const button of [toolSelectButton, toolPanButton, zoomInButton, zoomOutButton, zoomResetButton]) {
		button.disabled = !panAvailable;
	}
	rotateLeftButton.disabled = !isCameraActive;
	rotateRightButton.disabled = !isCameraActive;
	stopButton.disabled = !isCameraActive;
	startSidebarButton.disabled = isCameraActive;
	startSidebarButton.textContent = isCameraActive ? 'Cámara activa' : 'Activar cámara';
	toolSelectButton.classList.toggle('active', activeTool === 'select');
	toolPanButton.classList.toggle('active', activeTool === 'pan');
	stage.dataset['tool'] = activeTool;
}

// ---------------------------------------------------------------------------
// Metrics and logs
// ---------------------------------------------------------------------------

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
		['Catálogo activo', `${catalog.length} demo + Moxfield`],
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

// ---------------------------------------------------------------------------
// View transform, zoom and pan
// ---------------------------------------------------------------------------

function rotatedVideoSize() {
	const quarterTurn = rotationDegrees % 180 !== 0;

	return quarterTurn
		? { height: video.videoWidth, width: video.videoHeight }
		: { height: video.videoHeight, width: video.videoWidth };
}

function rawTransform(targetZoom, targetPanX, targetPanY) {
	const sourceWidth = previewCanvas.width;
	const sourceHeight = previewCanvas.height;
	const viewWidth = viewCanvas.width;
	const viewHeight = viewCanvas.height;
	if (sourceWidth === 0 || sourceHeight === 0) {
		return { baseScale: 1, scale: 1, tx: 0, ty: 0, viewHeight, viewWidth };
	}
	const baseScale = Math.min(viewWidth / sourceWidth, viewHeight / sourceHeight);
	const scale = baseScale * targetZoom;

	return {
		baseScale,
		scale,
		tx: viewWidth / 2 + targetPanX - (sourceWidth * scale) / 2,
		ty: viewHeight / 2 + targetPanY - (sourceHeight * scale) / 2,
		viewHeight,
		viewWidth,
	};
}

function clampPan() {
	const transform = rawTransform(zoom, 0, 0);
	const overflowX = Math.max(0, previewCanvas.width * transform.scale - viewCanvas.width);
	const overflowY = Math.max(0, previewCanvas.height * transform.scale - viewCanvas.height);
	panX = clamp(panX, -overflowX / 2, overflowX / 2);
	panY = clamp(panY, -overflowY / 2, overflowY / 2);
}

function currentTransform() {
	clampPan();

	return rawTransform(zoom, panX, panY);
}

function resizeViewport() {
	const dpr = Math.min(3, window.devicePixelRatio || 1);
	const bounds = stage.getBoundingClientRect();
	const width = Math.max(1, Math.round(bounds.width * dpr));
	const height = Math.max(1, Math.round(bounds.height * dpr));
	if (viewCanvas.width !== width || viewCanvas.height !== height) {
		viewCanvas.width = width;
		viewCanvas.height = height;
	}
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

function renderView() {
	if (viewCanvas.width === 0 || viewCanvas.height === 0) {
		return;
	}
	viewContext.setTransform(1, 0, 0, 1, 0, 0);
	viewContext.fillStyle = '#05070a';
	viewContext.fillRect(0, 0, viewCanvas.width, viewCanvas.height);
	if (previewCanvas.width === 0 || previewCanvas.height === 0) {
		return;
	}
	const transform = currentTransform();
	viewContext.imageSmoothingEnabled = true;
	viewContext.imageSmoothingQuality = 'high';
	viewContext.drawImage(
		previewCanvas,
		transform.tx,
		transform.ty,
		previewCanvas.width * transform.scale,
		previewCanvas.height * transform.scale
	);
	redrawSelection();
}

function previewLoop() {
	if (!isCameraActive) {
		return;
	}
	renderPreview();
	renderView();
	previewFrame = requestAnimationFrame(previewLoop);
}

function resetView() {
	zoom = 1;
	panX = 0;
	panY = 0;
	updateZoomLabel();
	renderView();
}

function zoomAroundViewPoint(nextZoom, viewPoint) {
	const before = currentTransform();
	const sourceX = (viewPoint.x - before.tx) / before.scale;
	const sourceY = (viewPoint.y - before.ty) / before.scale;
	zoom = clamp(nextZoom, 1, MAX_ZOOM);
	const after = rawTransform(zoom, 0, 0);
	panX = viewPoint.x - sourceX * after.scale - viewCanvas.width / 2 + (previewCanvas.width * after.scale) / 2;
	panY = viewPoint.y - sourceY * after.scale - viewCanvas.height / 2 + (previewCanvas.height * after.scale) / 2;
	clampPan();
	updateZoomLabel();
	renderView();
}

function zoomBy(factor, viewPoint) {
	zoomAroundViewPoint(zoom * factor, viewPoint ?? { x: viewCanvas.width / 2, y: viewCanvas.height / 2 });
}

function viewPointFromEvent(event) {
	const bounds = viewCanvas.getBoundingClientRect();

	return {
		x: ((event.clientX - bounds.left) / bounds.width) * viewCanvas.width,
		y: ((event.clientY - bounds.top) / bounds.height) * viewCanvas.height,
	};
}

function sourcePointFromView(point) {
	const transform = currentTransform();

	return {
		x: (point.x - transform.tx) / transform.scale,
		y: (point.y - transform.ty) / transform.scale,
	};
}

function viewPointFromSource(point) {
	const transform = currentTransform();

	return {
		x: transform.tx + point.x * transform.scale,
		y: transform.ty + point.y * transform.scale,
	};
}

let selectionFadeTimer;
let selectionHideTimer;

function clearSelectionTimers() {
	clearTimeout(selectionFadeTimer);
	clearTimeout(selectionHideTimer);
}

function redrawSelection() {
	if (selectionSourceRect === undefined || viewCanvas.width === 0 || viewCanvas.height === 0) {
		selectionElement.hidden = true;

		return;
	}
	const topLeft = viewPointFromSource({ x: selectionSourceRect.left, y: selectionSourceRect.top });
	const bottomRight = viewPointFromSource({
		x: selectionSourceRect.left + selectionSourceRect.width,
		y: selectionSourceRect.top + selectionSourceRect.height,
	});
	selectionElement.hidden = false;
	selectionElement.dataset['state'] = selectionState;
	selectionLabel.textContent = selectionText;
	selectionElement.style.left = `${(topLeft.x / viewCanvas.width) * 100}%`;
	selectionElement.style.top = `${(topLeft.y / viewCanvas.height) * 100}%`;
	selectionElement.style.width = `${((bottomRight.x - topLeft.x) / viewCanvas.width) * 100}%`;
	selectionElement.style.height = `${((bottomRight.y - topLeft.y) / viewCanvas.height) * 100}%`;
}

function showSelectionSource(rect, state = 'selecting', label = '') {
	if (rect === undefined) {
		hideSelection();

		return;
	}
	selectionSourceRect = rect;
	selectionState = state;
	selectionText = label;
	selectionElement.classList.remove('fading');
	redrawSelection();
}

function flashAcceptedSelection(rect, label) {
	clearSelectionTimers();
	showSelectionSource(rect, 'accepted', label);
	selectionFadeTimer = setTimeout(() => {
		selectionElement.classList.add('fading');
		selectionHideTimer = setTimeout(() => {
			hideSelection();
		}, 320);
	}, 380);
}

function hideSelection() {
	clearSelectionTimers();
	selectionSourceRect = undefined;
	selectionElement.classList.remove('fading');
	selectionElement.hidden = true;
}

function clampSourceRect(rect) {
	const left = clamp(rect.left, 0, Math.max(0, previewCanvas.width - 1));
	const top = clamp(rect.top, 0, Math.max(0, previewCanvas.height - 1));
	const right = clamp(rect.left + rect.width, left + 1, previewCanvas.width);
	const bottom = clamp(rect.top + rect.height, top + 1, previewCanvas.height);

	return { height: bottom - top, left, top, width: right - left };
}

// ---------------------------------------------------------------------------
// Results and history
// ---------------------------------------------------------------------------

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

function cardKey(card) {
	return card.name.toLowerCase();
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

function renderCurrentResult(entry) {
	if (entry === undefined) {
		resultPanel.hidden = true;
		resultEmpty.hidden = false;
		resultEmpty.textContent = 'Sin detecciones todavía.';

		return;
	}
	renderTrace(entry.trace ?? []);
	resultEmpty.hidden = true;
	resultPanel.hidden = false;
	if (entry.card.imageUrl) {
		resultImage.src = entry.card.imageUrl;
	} else {
		resultImage.removeAttribute('src');
	}
	resultImage.alt = entry.card.name;
	resultEngine.textContent = ENGINE_LABELS[entry.engineUsed] ?? entry.engineUsed;
	resultEngine.dataset['engine'] = entry.engineUsed;
	resultName.textContent = entry.card.name;
	resultPrint.textContent = formatPrint(entry.card);
	resultConfidence.textContent = entry.confidence;
	resultTime.textContent = `${entry.timeMs.toFixed(1)} ms en total`;
}

function renderHistory() {
	historyList.replaceChildren();
	if (history.length === 0) {
		const empty = document.createElement('div');
		empty.className = 'history-empty';
		empty.textContent = 'Aún no hay cartas detectadas.';
		historyList.append(empty);

		return;
	}
	for (const entry of history) {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'history-item';
		button.dataset['key'] = entry.key;

		let thumb;
		if (entry.card.imageUrl) {
			thumb = document.createElement('img');
			thumb.src = entry.card.imageUrl;
			thumb.alt = '';
		} else {
			thumb = document.createElement('div');
			thumb.className = 'history-thumb-placeholder';
		}

		const info = document.createElement('div');
		info.className = 'history-info';
		const name = document.createElement('div');
		name.className = 'history-name';
		name.textContent = entry.card.name;
		const print = document.createElement('div');
		print.className = 'history-print';
		print.textContent = formatPrint(entry.card);
		const meta = document.createElement('div');
		meta.className = 'history-meta';
		meta.textContent = `${ENGINE_LABELS[entry.engineUsed] ?? entry.engineUsed} · ${entry.confidence}`;
		info.append(name, print, meta);

		const time = document.createElement('span');
		time.className = 'history-time';
		time.textContent = new Date(entry.timestamp).toLocaleTimeString([], {
			hour: '2-digit',
			minute: '2-digit',
		});

		button.append(thumb, info, time);
		button.addEventListener('click', () => {
			currentResult = entry;
			renderCurrentResult(entry);
			setStatus(`Mostrando ${entry.card.name}`, 'ok');
		});
		historyList.append(button);
	}
}

function addHistory(result, source) {
	const card = result.card;
	if (card === undefined) {
		return undefined;
	}
	const key = cardKey(card);
	const existingIndex = history.findIndex(entry => entry.key === key);
	if (existingIndex >= 0) {
		history.splice(existingIndex, 1);
	}
	const entry = {
		card,
		confidence: result.confidence,
		engineUsed: result.engineUsed,
		key,
		source,
		timeMs: result.timeMs,
		timestamp: new Date().toISOString(),
		trace: result.trace,
	};
	history.unshift(entry);
	renderHistory();
	if (!card.imageUrl) {
		void resolveCardDetails(card)
			.then(resolved => {
				entry.card = resolved;
				renderHistory();
				if (currentResult?.key === key) {
					currentResult.card = resolved;
					renderCurrentResult(currentResult);
				}
			})
			.catch(error => {
				console.warn('[scanner] no se pudo resolver la carta en Scryfall', error);
			});
	}

	return entry;
}

function clearHistory() {
	history.length = 0;
	currentResult = undefined;
	renderCurrentResult(undefined);
	renderHistory();
	setStatus('Historial limpio.');
}

// ---------------------------------------------------------------------------
// Selection and scanning
// ---------------------------------------------------------------------------

function drawSourceRectToCrop(rect) {
	const clamped = clampSourceRect(rect);
	cropContext.drawImage(
		previewCanvas,
		clamped.left,
		clamped.top,
		clamped.width,
		clamped.height,
		0,
		0,
		CARD_WIDTH,
		CARD_HEIGHT
	);
	const scale = Math.min(1, 720 / clamped.height);
	ocrCanvas.width = Math.max(1, Math.round(clamped.width * scale));
	ocrCanvas.height = Math.max(1, Math.round(clamped.height * scale));
	ocrContext.drawImage(
		previewCanvas,
		clamped.left,
		clamped.top,
		clamped.width,
		clamped.height,
		0,
		0,
		ocrCanvas.width,
		ocrCanvas.height
	);
}

function handleScanResult(result, source) {
	const accepted = result.card !== undefined && result.trace.some(step => step.status === 'accepted');
	if (!accepted) {
		renderTrace(result.trace);

		return;
	}
	const entry = addHistory(result, source);
	currentResult = entry;
	renderCurrentResult(entry);
	setStatus(`Detectada: ${result.card.name} (${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed})`, 'ok');
}

function fitRectToCardAspect(rect) {
	const aspect = rect.width / rect.height;
	if (aspect > cardAspect) {
		const width = rect.height * cardAspect;

		return {
			height: rect.height,
			left: rect.left + (rect.width - width) / 2,
			top: rect.top,
			width,
		};
	}
	const height = rect.width / cardAspect;

	return {
		height,
		left: rect.left,
		top: rect.top + (rect.height - height) / 2,
		width: rect.width,
	};
}

async function scanSourceRect(rect, source) {
	if (isScanning) {
		return;
	}
	isScanning = true;
	const sourceRect = source === 'region' ? fitRectToCardAspect(rect) : rect;
	const clamped = clampSourceRect(sourceRect);
	try {
		drawSourceRectToCrop(clamped);
		const mode = modeSelect.value;
		const result = await scanCanvas(cropCanvas, mode, () => {}, ocrCanvas);
		recordScan(source, mode, result);
		const accepted =
			result.card !== undefined && result.trace.some(step => step.status === 'accepted');
		if (accepted && source === 'region') {
			flashAcceptedSelection(clamped, `✓ ${result.card.name} · ${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed}`);
		} else if (source !== 'region') {
			hideSelection();
		}
		if (!accepted) {
			hideSelection();
		}
		handleScanResult(result, source);
	} catch (error) {
		console.error(error);
		logEvent('scan-error', 'Error durante el escaneo', error instanceof Error ? error.message : String(error));
	} finally {
		isScanning = false;
	}
}

function pointCandidateRects(point) {
	const transform = currentTransform();
	const visibleHeight = viewCanvas.height / transform.scale;
	const candidates = [];
	const seen = new Set();
	for (const fraction of POINT_SCAN_FRACTIONS) {
		let height = clamp(visibleHeight * fraction, 40, previewCanvas.height);
		let width = height * cardAspect;
		if (width > previewCanvas.width) {
			width = previewCanvas.width;
			height = width / cardAspect;
		}
		for (const offset of POINT_SCAN_OFFSETS) {
			const left = clamp(point.x + offset.x * height - width / 2, 0, previewCanvas.width - width);
			const top = clamp(point.y + offset.y * height - height / 2, 0, previewCanvas.height - height);
			const rect = { height, left, top, width };
			const key = `${Math.round(left)}:${Math.round(top)}:${Math.round(width)}:${Math.round(height)}`;
			if (!seen.has(key)) {
				seen.add(key);
				candidates.push(rect);
			}
		}
	}

	return candidates;
}

async function scanPointAt(sourcePoint) {
	if (isScanning) {
		return;
	}
	const point = {
		x: clamp(sourcePoint.x, 0, previewCanvas.width),
		y: clamp(sourcePoint.y, 0, previewCanvas.height),
	};
	const mode = modeSelect.value;
	const candidates = pointCandidateRects(point);
	isScanning = true;
	try {
		let best;
		for (const rect of candidates) {
			// eslint-disable-next-line no-await-in-loop -- búsqueda local alrededor del clic
			const result = await evaluateHashRegion(previewCanvas, rect);
			const score = result.distance - result.margin;
			if (best === undefined || score < best.score) {
				best = { rect, result, score };
			}
			if (result.accepted) {
				break;
			}
		}
		if (best === undefined) {
			hideSelection();
			renderTrace([]);

			return;
		}
		if (best.result.accepted) {
			const result = {
				card: best.result.card,
				confidence: best.result.confidence,
				engineUsed: 'hash',
				timeMs: best.result.timeMs,
				trace: [
					{
						card: best.result.card,
						detail: `${best.result.confidence} · aceptado`,
						engine: 'hash',
						status: 'accepted',
						timeMs: best.result.timeMs,
					},
				],
			};
			recordScan('click', 'hash', result);
			flashAcceptedSelection(best.rect, `✓ ${best.result.card.name} · Hash DCT`);
			handleScanResult(result, 'click');

			return;
		}
		if (mode === 'hash') {
			const rejected = {
				card: best.result.card,
				confidence: best.result.confidence,
				engineUsed: 'hash',
				timeMs: best.result.timeMs,
				trace: [
					{
						card: best.result.card,
						detail: `${best.result.confidence} · no supera el umbral`,
						engine: 'hash',
						status: 'rejected',
						timeMs: best.result.timeMs,
					},
				],
			};
			recordScan('click', 'hash', rejected);
			renderTrace(rejected.trace);
			hideSelection();

			return;
		}
		drawSourceRectToCrop(best.rect);
		const stages = mode === 'hybrid' ? ['ocr', 'mobilenet'] : [mode];
		let lastResult;
		for (const stageMode of stages) {
			// eslint-disable-next-line no-await-in-loop -- etapas de la cascada sobre el mejor recorte
			const result = await scanCanvas(cropCanvas, stageMode, () => {}, ocrCanvas);
			recordScan('click', stageMode, result);
			const accepted =
				result.card !== undefined && result.trace.some(step => step.status === 'accepted');
			if (accepted) {
				flashAcceptedSelection(
					best.rect,
					`✓ ${result.card.name} · ${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed}`
				);
				handleScanResult(result, 'click');

				return;
			}
			lastResult = result;
		}
		renderTrace(lastResult?.trace ?? []);
		hideSelection();
	} catch (error) {
		console.error(error);
		logEvent('scan-error', 'Error durante el escaneo', error instanceof Error ? error.message : String(error));
	} finally {
		isScanning = false;
	}
}

async function scanUploadedImage() {
	if (uploadedImage === undefined || previewCanvas.width === 0) {
		return;
	}
	await scanSourceRect({ height: previewCanvas.height, left: 0, top: 0, width: previewCanvas.width }, 'upload');
}

// ---------------------------------------------------------------------------
// Camera lifecycle
// ---------------------------------------------------------------------------

function restoreCameraOptions() {
	try {
		const saved = JSON.parse(localStorage.getItem('poc-camera-options') ?? '{}');
		if (typeof saved['resolution'] === 'string' && [...videoResolutionSelect.options].some(option => option.value === saved['resolution'])) {
			videoResolutionSelect.value = saved['resolution'];
		}
		if (typeof saved['fps'] === 'string' && [...videoFpsSelect.options].some(option => option.value === saved['fps'])) {
			videoFpsSelect.value = saved['fps'];
		}
		if (typeof saved['facing'] === 'string' && [...videoFacingSelect.options].some(option => option.value === saved['facing'])) {
			videoFacingSelect.value = saved['facing'];
		}
		if (typeof saved['exact'] === 'boolean') {
			constraintsExactInput.checked = saved['exact'];
		}
	} catch {
		// Ignoramos opciones guardadas corruptas.
	}
}

function saveCameraOptions() {
	localStorage.setItem(
		'poc-camera-options',
		JSON.stringify({
			exact: constraintsExactInput.checked,
			facing: videoFacingSelect.value,
			fps: videoFpsSelect.value,
			resolution: videoResolutionSelect.value,
		})
	);
}

function buildVideoConstraints(useExact) {
	const base = {};
	const resolution = RESOLUTION_CONSTRAINTS[videoResolutionSelect.value];
	const resolutionWidth = resolution?.width ?? 1920;
	const resolutionHeight = resolution?.height ?? 1080;
	if (useExact) {
		base.width = { exact: resolutionWidth };
		base.height = { exact: resolutionHeight };
	} else {
		base.width = { ideal: resolutionWidth };
		base.height = { ideal: resolutionHeight };
	}
	const fpsValue = videoFpsSelect.value;
	if (fpsValue !== 'auto') {
		const fps = Number(fpsValue);
		base.frameRate = useExact ? { exact: fps } : { ideal: fps };
	} else {
		base.frameRate = useExact ? { exact: 30 } : { ideal: 30 };
	}

	return base;
}

async function refreshCameraDevices() {
	if (navigator.mediaDevices?.enumerateDevices === undefined) {
		return;
	}
	try {
		const devices = await navigator.mediaDevices.enumerateDevices();
		const previous = cameraDeviceSelect.value;
		const inputs = devices.filter(device => device.kind === 'videoinput');
		const options = [new Option('Automática (trasera por defecto)', '')];
		for (const [index, device] of inputs.entries()) {
			options.push(new Option(device.label || `Cámara ${index + 1}`, device.deviceId));
		}
		cameraDeviceSelect.replaceChildren(...options);
		if (inputs.some(device => device.deviceId === previous)) {
			cameraDeviceSelect.value = previous;
		}
	} catch (error) {
		logEvent('camera-devices-error', 'No se pudieron enumerar las cámaras', error instanceof Error ? error.message : String(error));
	}
}

async function applyTrackAdvancedConstraints() {
	if (currentVideoTrack === undefined) {
		return;
	}
	const advanced = [];
	if (!hardwareZoomField.hidden) {
		advanced.push({ zoom: hardwareZoomValue });
	}
	if (!torchField.hidden) {
		advanced.push({ torch: torchToggle.checked });
	}
	if (advanced.length === 0) {
		return;
	}
	try {
		await currentVideoTrack.applyConstraints({ advanced });
	} catch (error) {
		logEvent(
			'camera-constraints-error',
			'No se pudieron aplicar restricciones avanzadas',
			error instanceof Error ? error.message : String(error)
		);
	}
}

function configureTrackCapabilities(track) {
	const capabilities = typeof track.getCapabilities === 'function' ? track.getCapabilities() : {};
	const zoom = capabilities['zoom'];
	if (zoom !== undefined && typeof zoom.max === 'number' && zoom.max > (zoom.min ?? 1)) {
		hardwareZoomField.hidden = false;
		const minimum = typeof zoom.min === 'number' ? zoom.min : 1;
		hardwareZoomInput.min = String(minimum);
		hardwareZoomInput.max = String(zoom.max);
		hardwareZoomInput.step = String(typeof zoom.step === 'number' ? zoom.step : 0.1);
		hardwareZoomValue = clamp(hardwareZoomValue, minimum, zoom.max);
		hardwareZoomInput.value = String(hardwareZoomValue);
		hardwareZoomLabel.textContent = `${hardwareZoomValue.toFixed(1)}×`;
	} else {
		hardwareZoomField.hidden = true;
	}
	const torch = capabilities['torch'];
	const hasTorch = Array.isArray(torch) ? torch.includes(true) : Boolean(torch);
	if (hasTorch) {
		torchField.hidden = false;
		torchToggle.checked = false;
	} else {
		torchField.hidden = true;
		torchToggle.checked = false;
	}
	const focus = Array.isArray(capabilities['focusMode']) ? capabilities['focusMode'].join('/') : 'no';
	const zoomSummary = zoom !== undefined ? `${zoom.min ?? 1}–${zoom.max}` : 'no';
	cameraCapabilitiesElement.textContent = `Capacidades del track: zoom ${zoomSummary} · torch ${hasTorch ? 'sí' : 'no'} · focus ${focus}`;
	void applyTrackAdvancedConstraints();
}

function shutdownCamera() {
	isCameraActive = false;
	cancelAnimationFrame(previewFrame);
	if (stream !== undefined) {
		for (const track of stream.getTracks()) {
			track.stop();
		}
		stream = undefined;
	}
	currentVideoTrack = undefined;
	hardwareZoomField.hidden = true;
	torchField.hidden = true;
	torchToggle.checked = false;
	cameraCapabilitiesElement.textContent = 'Capacidades de la cámara: se mostrarán al activarla.';
	video.srcObject = undefined;
	previewFrame = undefined;
	activePointers.clear();
	pinchState = undefined;
	panPointerLast = undefined;
	selectionStartSource = undefined;
	isSelecting = false;
	hideSelection();
	stage.dataset['camera'] = 'false';
	updateToolbarState();
}

async function ensureHighResolution(track) {
	if (track === undefined || typeof track.applyConstraints !== 'function') {
		return;
	}
	const settings = track.getSettings();
	const width = settings.width ?? 0;
	const height = settings.height ?? 0;
	const longSide = Math.max(width, height);
	const shortSide = Math.min(width, height);
	if (longSide >= 1280 && shortSide >= 720) {
		return;
	}
	try {
		const capabilities = typeof track.getCapabilities === 'function' ? track.getCapabilities() : {};
		const capWidth = capabilities.width?.max ?? 1920;
		const capHeight = capabilities.height?.max ?? 1080;
		const targetLong = Math.min(1920, Math.max(capWidth, capHeight));
		const targetShort = Math.min(1080, Math.min(capWidth, capHeight));
		const targetWidth = width >= height ? targetLong : targetShort;
		const targetHeight = width >= height ? targetShort : targetLong;
		await track.applyConstraints({
			height: { ideal: targetHeight },
			width: { ideal: targetWidth },
		});
	} catch {
		// Algunos Safari/iOS rechazan reaplicar constraints; nos quedamos con el stream inicial.
	}
}

async function openCameraStream() {
	const deviceId = cameraDeviceSelect.value;
	const facing = videoFacingSelect.value;
	const exact = constraintsExactInput.checked;
	const buildAttempts = useExact => {
		const base = buildVideoConstraints(useExact);
		const attempts = [];
		if (deviceId !== '') {
			attempts.push({ audio: false, video: { ...base, deviceId: { exact: deviceId } } });
			if (!useExact) {
				attempts.push({ audio: false, video: { ...base, deviceId: { ideal: deviceId } } });
			}
		} else if (facing !== 'any') {
			attempts.push({ audio: false, video: { ...base, facingMode: { exact: facing } } });
			attempts.push({ audio: false, video: { ...base, facingMode: { ideal: facing } } });
		}
		attempts.push({ audio: false, video: base });

		return attempts;
	};
	const exactAttempts = buildAttempts(exact);
	const relaxedAttempts = exact ? buildAttempts(false) : [];
	const attempts = [...exactAttempts, ...relaxedAttempts];
	let lastError;
	for (const [index, constraints] of attempts.entries()) {
		try {
			// eslint-disable-next-line no-await-in-loop -- fallback constraints are tried in order
			const stream = await navigator.mediaDevices.getUserMedia(constraints);
			const track = stream.getVideoTracks()[0];
			if (!exact) {
				// eslint-disable-next-line no-await-in-loop -- best effort upgrade when the device starts low
				await ensureHighResolution(track);
			}

			return { relaxed: exact && index >= exactAttempts.length, stream };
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
	if (uploadedUrl !== undefined) {
		URL.revokeObjectURL(uploadedUrl);
		uploadedUrl = undefined;
	}
	uploadedImage = undefined;
	shutdownCamera();
	placeholder.hidden = false;
	placeholder.querySelector('h1').textContent = 'Card Scanner';
	placeholder.querySelector('p:not(.eyebrow)').textContent = 'Solicitando cámara… acepta el permiso del navegador.';
	setStatus('Solicitando cámara…');

	try {
		const opened = await openCameraStream();
		stream = opened.stream;
		video.srcObject = stream;
		await video.play();
		const videoTrack = stream.getVideoTracks()[0];
		currentVideoTrack = videoTrack;
		const settings = videoTrack?.getSettings() ?? {};
		const facingMode = settings.facingMode ?? 'unknown';
		const resolution = `${settings.width ?? video.videoWidth}x${settings.height ?? video.videoHeight}`;
		isCameraActive = true;
		stage.dataset['camera'] = 'true';
		placeholder.hidden = true;
		resizeViewport();
		resetView();
		renderPreview();
		renderView();
		previewFrame = requestAnimationFrame(previewLoop);
		configureTrackCapabilities(videoTrack);
		updateToolbarState();
		void refreshCameraDevices();
		setStatus(
			facingMode === 'user'
				? `Cámara frontal activa (${resolution}). Arrastra un recuadro o haz clic sobre una carta.`
				: `Cámara activa (${resolution}). Arrastra un recuadro o haz clic sobre una carta.`,
			'ok'
		);
		const fps = settings.frameRate === undefined ? '?' : Math.round(settings.frameRate);
		const deviceLabel =
			videoTrack?.label || settings.deviceId || cameraDeviceSelect.selectedOptions[0]?.textContent || '?';
		logEvent(
			'camera',
			'Cámara activa',
			`${resolution} @ ${fps}fps · facing=${facingMode} · device=${deviceLabel} · rotación=${rotationDegrees}°${opened.relaxed ? ' · restricciones exactas relajadas' : ''}`
		);
	} catch (error) {
		isCameraActive = false;
		updateToolbarState();
		placeholder.hidden = false;
		placeholder.querySelector('h1').textContent = 'No se pudo abrir la cámara';
		placeholder.querySelector('p:not(.eyebrow)').textContent =
			error instanceof DOMException && error.name === 'NotAllowedError'
				? 'Permiso denegado. Puedes usar “Probar con imagen”.'
				: 'Puedes usar “Probar con imagen” como alternativa.';
		setStatus('No se pudo abrir la cámara.', 'error');
		logEvent('camera-error', 'No se pudo abrir la cámara', error instanceof Error ? error.message : String(error));
	}
}

function stopCamera() {
	shutdownCamera();
	if (uploadedUrl !== undefined) {
		URL.revokeObjectURL(uploadedUrl);
		uploadedUrl = undefined;
	}
	uploadedImage = undefined;
	previewCanvas.width = 0;
	previewCanvas.height = 0;
	resetView();
	placeholder.hidden = false;
	placeholder.querySelector('h1').textContent = 'Card Scanner';
	placeholder.querySelector('p:not(.eyebrow)').textContent =
		'Abre la cámara y arrastra un recuadro sobre cualquier carta de la mesa. También puedes hacer clic sobre una carta o probar con una imagen.';
	updateToolbarState();
	setStatus('Cámara detenida.');
}

function setRotation(nextRotation) {
	rotationDegrees = ((nextRotation % 360) + 360) % 360;
	localStorage.setItem('poc-rotation', String(rotationDegrees));
	if (isCameraActive) {
		resetView();
		renderPreview();
		renderView();
	}
	logEvent('rotation', `Rotación de cámara: ${rotationDegrees}°`);
}

// ---------------------------------------------------------------------------
// Pointer interaction: selection, click, pan and pinch
// ---------------------------------------------------------------------------

function selectionBounds(start, current) {
	const left = Math.min(start.x, current.x);
	const top = Math.min(start.y, current.y);
	const right = Math.max(start.x, current.x);
	const bottom = Math.max(start.y, current.y);

	return { height: bottom - top, left, top, width: right - left };
}

viewCanvas.addEventListener('pointerdown', event => {
	if (!hasViewContent()) {
		return;
	}
	event.preventDefault();
	viewCanvas.setPointerCapture(event.pointerId);
	const point = viewPointFromEvent(event);
	activePointers.set(event.pointerId, point);

	if (activePointers.size === 2) {
		if (selectionState === 'selecting') {
			hideSelection();
		}
		isSelecting = false;
		selectionStartSource = undefined;
		panPointerLast = undefined;
		const [first, second] = [...activePointers.values()];
		const midpoint = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
		pinchState = {
			distance: Math.hypot(first.x - second.x, first.y - second.y) || 1,
			source: sourcePointFromView(midpoint),
			startZoom: zoom,
		};

		return;
	}
	if (activePointers.size > 2) {
		return;
	}
	if (activeTool === 'pan') {
		panPointerLast = point;

		return;
	}
	if (isScanning) {
		return;
	}
	selectionStartSource = sourcePointFromView(point);
	isSelecting = true;
});

viewCanvas.addEventListener('pointermove', event => {
	if (!activePointers.has(event.pointerId)) {
		return;
	}
	const point = viewPointFromEvent(event);
	activePointers.set(event.pointerId, point);

	if (activePointers.size >= 2 && pinchState !== undefined) {
		const [first, second] = [...activePointers.values()];
		const distance = Math.hypot(first.x - second.x, first.y - second.y) || 1;
		const midpoint = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
		zoom = clamp(pinchState.startZoom * (distance / pinchState.distance), 1, MAX_ZOOM);
		const transform = rawTransform(zoom, 0, 0);
		panX =
			midpoint.x -
			pinchState.source.x * transform.scale -
			viewCanvas.width / 2 +
			(previewCanvas.width * transform.scale) / 2;
		panY =
			midpoint.y -
			pinchState.source.y * transform.scale -
			viewCanvas.height / 2 +
			(previewCanvas.height * transform.scale) / 2;
		clampPan();
		updateZoomLabel();
		renderView();

		return;
	}

	if (activeTool === 'pan' && panPointerLast !== undefined && activePointers.size === 1) {
		panX += point.x - panPointerLast.x;
		panY += point.y - panPointerLast.y;
		panPointerLast = point;
		clampPan();
		renderView();

		return;
	}

	if (isSelecting && selectionStartSource !== undefined) {
		const current = sourcePointFromView(point);
		const rect = selectionBounds(selectionStartSource, current);
		if (rect.width > 0 || rect.height > 0) {
			showSelectionSource(rect, 'selecting', 'Recuadro de escaneo');
		}
	}
});

function finishPointer(event, cancelled) {
	if (!activePointers.has(event.pointerId)) {
		return;
	}
	const point = viewPointFromEvent(event);
	activePointers.delete(event.pointerId);
	if (activePointers.size < 2) {
		pinchState = undefined;
	}
	if (activePointers.size === 0) {
		panPointerLast = undefined;
		if (!cancelled && isSelecting && selectionStartSource !== undefined) {
			const start = selectionStartSource;
			const current = sourcePointFromView(point);
			selectionStartSource = undefined;
			isSelecting = false;
			const rect = selectionBounds(start, current);
			const transform = currentTransform();
			const displayWidth = rect.width * transform.scale;
			const displayHeight = rect.height * transform.scale;
			hideSelection();
			if (displayWidth < 14 || displayHeight < 14) {
				void scanPointAt(start);
			} else {
				void scanSourceRect(rect, 'region');
			}
		} else {
			if (isSelecting && selectionState === 'selecting') {
				hideSelection();
			}
			selectionStartSource = undefined;
			isSelecting = false;
		}

		return;
	}
	if (isSelecting && selectionState === 'selecting') {
		hideSelection();
	}
	selectionStartSource = undefined;
	isSelecting = false;
	if (activeTool === 'pan') {
		panPointerLast = point;
	}
}

viewCanvas.addEventListener('pointerup', event => finishPointer(event, false));
viewCanvas.addEventListener('pointercancel', event => finishPointer(event, true));
viewCanvas.addEventListener(
	'wheel',
	event => {
		if (!hasViewContent()) {
			return;
		}
		event.preventDefault();
		const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
		zoomBy(factor, viewPointFromEvent(event));
	},
	{ passive: false }
);

// ---------------------------------------------------------------------------
// Controls and file inputs
// ---------------------------------------------------------------------------

startButton.addEventListener('click', () => {
	void startCamera();
});
startSidebarButton.addEventListener('click', () => {
	void startCamera();
});
stopButton.addEventListener('click', stopCamera);
rotateLeftButton.addEventListener('click', () => setRotation(rotationDegrees - 90));
rotateRightButton.addEventListener('click', () => setRotation(rotationDegrees + 90));
zoomInButton.addEventListener('click', () => zoomBy(1.25));
zoomOutButton.addEventListener('click', () => zoomBy(1 / 1.25));
zoomResetButton.addEventListener('click', resetView);
toolSelectButton.addEventListener('click', () => {
	activeTool = 'select';
	updateToolbarState();
});
toolPanButton.addEventListener('click', () => {
	activeTool = 'pan';
	updateToolbarState();
});
toggleSidebarButton.addEventListener('click', () => {
	const collapsed = sidebar.dataset['collapsed'] === 'true';
	sidebar.dataset['collapsed'] = String(!collapsed);
	app.classList.toggle('sidebar-collapsed', !collapsed);
	toggleSidebarButton.textContent = collapsed ? '›' : '‹';
	toggleSidebarButton.setAttribute('aria-label', collapsed ? 'Ocultar panel' : 'Mostrar panel');
});
clearHistoryButton.addEventListener('click', clearHistory);
exportLogsButton.addEventListener('click', exportLogs);
clearLogsButton.addEventListener('click', resetMetrics);
applyCameraOptionsButton.addEventListener('click', async () => {
	saveCameraOptions();
	logEvent('camera-options', 'Aplicando opciones de cámara', {
		device: cameraDeviceSelect.value || 'auto',
		exact: constraintsExactInput.checked,
		facing: videoFacingSelect.value,
		fps: videoFpsSelect.value,
		resolution: videoResolutionSelect.value,
	});
	if (isCameraActive) {
		shutdownCamera();
		await startCamera();
	} else {
		setStatus('Opciones guardadas; se aplicarán al activar la cámara.');
	}
});
for (const select of [videoResolutionSelect, videoFpsSelect, videoFacingSelect]) {
	select.addEventListener('change', saveCameraOptions);
}
constraintsExactInput.addEventListener('change', saveCameraOptions);
hardwareZoomInput.addEventListener('input', () => {
	hardwareZoomValue = Number.parseFloat(hardwareZoomInput.value) || 1;
	localStorage.setItem('poc-hw-zoom', String(hardwareZoomValue));
	hardwareZoomLabel.textContent = `${hardwareZoomValue.toFixed(1)}×`;
	void applyTrackAdvancedConstraints();
});
torchToggle.addEventListener('change', () => {
	void applyTrackAdvancedConstraints();
});
if (navigator.mediaDevices?.addEventListener !== undefined) {
	navigator.mediaDevices.addEventListener('devicechange', () => {
		void refreshCameraDevices();
	});
}
window.addEventListener('resize', () => {
	resizeViewport();
	if (hasViewContent()) {
		renderView();
	}
});

async function handleImageFile(file) {
	if (file === undefined) {
		return;
	}
	shutdownCamera();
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
	previewCanvas.width = image.naturalWidth || image.width;
	previewCanvas.height = image.naturalHeight || image.height;
	previewContext.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
	previewContext.drawImage(image, 0, 0, previewCanvas.width, previewCanvas.height);
	placeholder.hidden = true;
	activePointers.clear();
	pinchState = undefined;
	selectionStartSource = undefined;
	isSelecting = false;
	hideSelection();
	resizeViewport();
	resetView();
	updateToolbarState();
	logEvent('upload', `Imagen cargada: ${file.name}`, `${file.size} bytes`);
	await scanUploadedImage();
}

for (const input of fileInputs) {
	input.addEventListener('change', async event => {
		const file = event.target.files?.[0];
		await handleImageFile(file);
		event.target.value = '';
	});
}

modeSelect.addEventListener('change', async () => {
	if (uploadedImage !== undefined) {
		await scanUploadedImage();
	}
});

catalogChip.textContent = `Índice Moxfield + demo ${catalog.length} · ${index.mobilenet.dimension}d`;
restoreCameraOptions();
void refreshCameraDevices();
resizeViewport();
resetView();
updateToolbarState();
renderCurrentResult(undefined);
renderHistory();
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

window.scannerPoc = { catalog, history, index, logs, metrics, scanCanvas };
