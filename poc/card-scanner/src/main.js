import { catalog, index, scanCanvas } from './browser/engines.js';
import { CARD_HEIGHT, CARD_WIDTH } from './shared/regions.js';

const video = document.querySelector('#video');
const stage = document.querySelector('#stage');
const guide = document.querySelector('#guide');
const placeholder = document.querySelector('#placeholder');
const uploadPreview = document.querySelector('#upload-preview');
const startButton = document.querySelector('#start-camera');
const stopButton = document.querySelector('#stop-camera');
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
const traceElement = document.querySelector('#trace');

const cropCanvas = document.createElement('canvas');
cropCanvas.width = CARD_WIDTH;
cropCanvas.height = CARD_HEIGHT;
const cropContext = cropCanvas.getContext('2d', { willReadFrequently: true });
cropContext.imageSmoothingEnabled = true;
cropContext.imageSmoothingQuality = 'high';

const ENGINE_LABELS = { hash: 'Hash DCT', ocr: 'OCR', mobilenet: 'MobileNetV2' };
const cardAspect = CARD_WIDTH / CARD_HEIGHT;

let stream;
let cameraActive = false;
let scanning = false;
let scanTimer;
let guideRect = { x: 0, y: 0, width: 1, height: 1 };
let uploadedImage;
let uploadedUrl;

catalogChip.textContent = `${catalog.length} cartas · ${index.hash.entries.length} hashes · ${index.mobilenet.dimension}d`;

function setStatus(message, kind = '') {
	statusElement.textContent = message;
	statusElement.dataset['kind'] = kind;
}

function layoutGuide() {
	if (!cameraActive) {
		return;
	}
	const aspect = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9;
	let heightFraction = 0.82;
	let widthFraction = (heightFraction * cardAspect) / aspect;
	if (widthFraction > 0.82) {
		widthFraction = 0.82;
		heightFraction = (widthFraction * aspect) / cardAspect;
	}
	guideRect = {
		x: (1 - widthFraction) / 2,
		y: (1 - heightFraction) / 2,
		width: widthFraction,
		height: heightFraction,
	};
	guide.style.left = `${guideRect.x * 100}%`;
	guide.style.top = `${guideRect.y * 100}%`;
	guide.style.width = `${guideRect.width * 100}%`;
	guide.style.height = `${guideRect.height * 100}%`;
}

function drawVideoCrop() {
	const sourceX = guideRect.x * video.videoWidth;
	const sourceY = guideRect.y * video.videoHeight;
	const sourceWidth = guideRect.width * video.videoWidth;
	const sourceHeight = guideRect.height * video.videoHeight;
	cropContext.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, CARD_WIDTH, CARD_HEIGHT);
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

function renderResult(result) {
	renderTrace(result.trace);
	if (result.card === undefined) {
		resultPanel.hidden = true;
		resultEmpty.hidden = false;
		resultEmpty.textContent = 'Sin lectura fiable.';

		return;
	}
	resultEmpty.hidden = true;
	resultPanel.hidden = false;
	resultImage.src = result.card.imageUrl;
	resultImage.alt = result.card.name;
	resultEngine.textContent = ENGINE_LABELS[result.engineUsed] ?? result.engineUsed;
	resultEngine.dataset['engine'] = result.engineUsed;
	resultName.textContent = result.card.name;
	resultPrint.textContent = `${result.card.set.toUpperCase()} · #${result.card.collectorNumber} · ${result.card.setName}`;
	resultConfidence.textContent = result.confidence;
	resultTime.textContent = `${result.timeMs.toFixed(1)} ms en total`;
	setStatus(`Leído: ${result.card.name} (${ENGINE_LABELS[result.engineUsed] ?? result.engineUsed})`, 'ok');
}

async function scanCurrentCanvas() {
	if (scanning) {
		return;
	}
	scanning = true;
	try {
		const result = await scanCanvas(cropCanvas, modeSelect.value, message => setStatus(message));
		renderResult(result);
	} catch (error) {
		console.error(error);
		setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`, 'error');
	} finally {
		scanning = false;
	}
}

function scheduleCameraLoop() {
	if (!cameraActive) {
		return;
	}
	clearTimeout(scanTimer);
	scanTimer = setTimeout(async () => {
		if (!cameraActive) {
			return;
		}
		if (!scanning) {
			drawVideoCrop();
			await scanCurrentCanvas();
		}
		scheduleCameraLoop();
	}, 180);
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
		stream = await navigator.mediaDevices.getUserMedia({
			audio: false,
			video: {
				facingMode: { ideal: 'environment' },
				width: { ideal: 1280 },
				height: { ideal: 720 },
			},
		});
		video.srcObject = stream;
		await video.play();
		cameraActive = true;
		video.style.display = 'block';
		guide.hidden = false;
		placeholder.hidden = true;
		if (video.videoWidth > 0 && video.videoHeight > 0) {
			stage.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
		}
		layoutGuide();
		startButton.disabled = true;
		stopButton.disabled = false;
		setStatus('Cámara activa. Alinea la carta dentro de la guía.');
		scheduleCameraLoop();
	} catch (error) {
		cameraActive = false;
		stopButton.disabled = true;
		startButton.disabled = false;
		video.style.display = 'none';
		placeholder.hidden = false;
		placeholder.querySelector('strong').textContent = 'No se pudo abrir la cámara';
		placeholder.querySelector('span').textContent =
			error instanceof DOMException && error.name === 'NotAllowedError'
				? 'Permiso denegado. Puedes usar “Probar con imagen”.'
				: 'Puedes usar “Probar con imagen” como alternativa.';
		setStatus('No se pudo abrir la cámara.', 'error');
	}
}

function stopCamera() {
	cameraActive = false;
	clearTimeout(scanTimer);
	if (stream !== undefined) {
		for (const track of stream.getTracks()) {
			track.stop();
		}
		stream = undefined;
	}
	video.srcObject = null;
	video.style.display = 'none';
	guide.hidden = true;
	startButton.disabled = false;
	stopButton.disabled = true;
	if (uploadPreview.hidden) {
		placeholder.hidden = false;
		placeholder.querySelector('strong').textContent = 'La cámara está apagada';
		placeholder.querySelector('span').textContent = 'Activa la cámara o carga una imagen de carta para probar el pipeline.';
	}
	setStatus('Cámara detenida.');
}

startButton.addEventListener('click', () => {
	void startCamera();
});
stopButton.addEventListener('click', stopCamera);
window.addEventListener('resize', layoutGuide);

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

		return;
	}
	uploadedImage = image;
	stage.style.aspectRatio = `${CARD_WIDTH} / ${CARD_HEIGHT}`;
	guide.hidden = true;
	placeholder.hidden = true;
	uploadPreview.hidden = false;
	uploadPreview.src = uploadedUrl;
	drawUploadedImage(image);
	await scanCurrentCanvas();
});

modeSelect.addEventListener('change', async () => {
	if (uploadedImage !== undefined && !uploadPreview.hidden) {
		drawUploadedImage(uploadedImage);
		await scanCurrentCanvas();
	}
});

window.scannerPoc = { catalog, index, scanCanvas };
