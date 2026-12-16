// Perceptual hash close to Moxfield's scanner index format: resize the card to
// 64x64 grayscale, compute a 16x16 DCT and threshold it against its median.
// The result is 256 bits stored as eight unsigned 32-bit words.

const GRID = 64;
const DCT_SIZE = 16;
const WORDS = 8;

const COSINES = Array.from({ length: DCT_SIZE }, (_, frequency) =>
	Array.from({ length: GRID }, (_, position) => Math.cos((Math.PI * (position + 0.5) * frequency) / GRID))
);

function popcount(value) {
	let x = value >>> 0;
	x -= (x >>> 1) & 0x55_55_55_55;
	x = (x & 0x33_33_33_33) + ((x >>> 2) & 0x33_33_33_33);
	return (((x + (x >>> 4)) & 0x0f_0f_0f_0f) * 0x01_01_01_01) >>> 24;
}

function sampleLuma(pixels, width, height, channels, region = { x0: 0, x1: 1, y0: 0, y1: 1 }) {
	const luma = new Float64Array(GRID * GRID);
	for (let y = 0; y < GRID; y++) {
		const sourceY = Math.min(
			height - 1,
			Math.max(0, (region.y0 + ((y + 0.5) / GRID) * (region.y1 - region.y0)) * height - 0.5)
		);
		const y0 = Math.floor(sourceY);
		const y1 = Math.min(height - 1, y0 + 1);
		const fy = sourceY - y0;
		for (let x = 0; x < GRID; x++) {
			const sourceX = Math.min(
				width - 1,
				Math.max(0, (region.x0 + ((x + 0.5) / GRID) * (region.x1 - region.x0)) * width - 0.5)
			);
			const x0 = Math.floor(sourceX);
			const x1 = Math.min(width - 1, x0 + 1);
			const fx = sourceX - x0;

			const p00 = (y0 * width + x0) * channels;
			const p10 = (y0 * width + x1) * channels;
			const p01 = (y1 * width + x0) * channels;
			const p11 = (y1 * width + x1) * channels;

			const l00 = 0.299 * pixels[p00] + 0.587 * pixels[p00 + 1] + 0.114 * pixels[p00 + 2];
			const l10 = 0.299 * pixels[p10] + 0.587 * pixels[p10 + 1] + 0.114 * pixels[p10 + 2];
			const l01 = 0.299 * pixels[p01] + 0.587 * pixels[p01 + 1] + 0.114 * pixels[p01 + 2];
			const l11 = 0.299 * pixels[p11] + 0.587 * pixels[p11 + 1] + 0.114 * pixels[p11 + 2];

			const top = l00 * (1 - fx) + l10 * fx;
			const bottom = l01 * (1 - fx) + l11 * fx;
			luma[y * GRID + x] = top * (1 - fy) + bottom * fy;
		}
	}

	return luma;
}

function dctHash(luma) {
	const horizontal = new Float64Array(GRID * DCT_SIZE);
	for (let y = 0; y < GRID; y++) {
		const row = y * GRID;
		for (let u = 0; u < DCT_SIZE; u++) {
			let sum = 0;
			for (let x = 0; x < GRID; x++) {
				sum += luma[row + x] * COSINES[u][x];
			}
			horizontal[y * DCT_SIZE + u] = sum;
		}
	}

	const coefficients = new Float64Array(DCT_SIZE * DCT_SIZE);
	for (let v = 0; v < DCT_SIZE; v++) {
		for (let u = 0; u < DCT_SIZE; u++) {
			let sum = 0;
			for (let y = 0; y < GRID; y++) {
				sum += horizontal[y * DCT_SIZE + u] * COSINES[v][y];
			}
			coefficients[v * DCT_SIZE + u] = sum;
		}
	}

	const sorted = Float64Array.from(coefficients.subarray(1)).sort();
	const median = sorted[sorted.length >> 1];
	const words = new Uint32Array(WORDS);
	for (let index = 0; index < coefficients.length; index++) {
		if (coefficients[index] > median) {
			words[index >> 5] |= 1 << (31 & index);
		}
	}

	return Array.from(words);
}

function hashFromPixels(pixels, width, height, channels = 4) {
	return dctHash(sampleLuma(pixels, width, height, channels));
}

// Moxfield's scanner worker hashes the inner 90% x 92% of the card instead of
// the full rectangle; matching that crop lets us reuse their public index.
function hashCardFromPixels(pixels, width, height, channels = 4) {
	return dctHash(sampleLuma(pixels, width, height, channels, { x0: 0.05, x1: 0.95, y0: 0.04, y1: 0.96 }));
}

function hammingDistance(left, right) {
	let distance = 0;
	for (let index = 0; index < WORDS; index++) {
		distance += popcount((left[index] ^ right[index]) >>> 0);
	}

	return distance;
}

function hammingDistanceOffset(left, right, offset) {
	let distance = 0;
	for (let index = 0; index < WORDS; index++) {
		distance += popcount((left[index] ^ right[offset + index]) >>> 0);
	}

	return distance;
}

export { DCT_SIZE, GRID, WORDS, hammingDistance, hammingDistanceOffset, hashCardFromPixels, hashFromPixels };
