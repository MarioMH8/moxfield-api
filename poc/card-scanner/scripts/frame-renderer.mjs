import { CARD_HEIGHT, CARD_WIDTH } from '../src/shared/regions.js';

// Synthetic camera-like frames over the same guide crop used by the web POC.
// The catalog image is warped into the guide with a homography so we can test
// perspective, imperfect alignment, glare, low light and blur deterministically.

const CONDITIONS = {
	clean: { scale: 1, rotation: 0, shift: 0, perspective: 0, brightness: 1, contrast: 1, noise: 0, glare: 0, blur: 0 },
	tilt: {
		scale: 0.9,
		rotation: 4.5,
		shift: 6,
		perspective: 0.035,
		brightness: 0.98,
		contrast: 1,
		noise: 0,
		glare: 0,
		blur: 0,
	},
	glare: { scale: 1, rotation: 0, shift: 0, perspective: 0, brightness: 0.92, contrast: 1, noise: 0, glare: 0.45, blur: 0 },
	dim_blur: { scale: 1, rotation: 0, shift: 0, perspective: 0, brightness: 0.5, contrast: 0.85, noise: 7, glare: 0, blur: 2 },
	hard: {
		scale: 0.9,
		rotation: 5,
		shift: 7,
		perspective: 0.04,
		brightness: 0.65,
		contrast: 0.9,
		noise: 8,
		glare: 0.35,
		blur: 1,
	},
};

function hashString(value) {
	let hash = 2_166_136_261;
	for (let index = 0; index < value.length; index++) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 16_777_619);
	}

	return hash >>> 0;
}

function mulberry32(seed) {
	let state = seed >>> 0;

	return () => {
		state += 0x6d_2b_79_f5;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);

		return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
	};
}

function solveLinear(matrix) {
	const size = matrix.length;
	for (let column = 0; column < size; column++) {
		let pivot = column;
		for (let row = column + 1; row < size; row++) {
			if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) {
				pivot = row;
			}
		}
		[matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
		const divisor = matrix[column][column];
		if (Math.abs(divisor) < 1e-12) {
			throw new Error('Singular homography');
		}
		for (let index = column; index <= size; index++) {
			matrix[column][index] /= divisor;
		}
		for (let row = 0; row < size; row++) {
			if (row === column) {
				continue;
			}
			const factor = matrix[row][column];
			for (let index = column; index <= size; index++) {
				matrix[row][index] -= factor * matrix[column][index];
			}
		}
	}

	return matrix.map(row => row[size]);
}

function homographyFromDestToUnit(quad) {
	// quad: top-left, top-right, bottom-right, bottom-left in destination pixels.
	const unit = [
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 1],
	];
	const matrix = [];
	for (const [pointIndex, [x, y]] of quad.entries()) {
		const [u, v] = unit[pointIndex];
		matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
		matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
	}
	const solution = solveLinear(matrix);

	return solution;
}

function mapPoint(h, x, y) {
	const denominator = h[6] * x + h[7] * y + 1;

	return [(h[0] * x + h[1] * y + h[2]) / denominator, (h[3] * x + h[4] * y + h[5]) / denominator];
}

function sampleBilinear(rgb, width, height, u, v) {
	const sourceX = Math.min(width - 1, Math.max(0, u * width - 0.5));
	const sourceY = Math.min(height - 1, Math.max(0, v * height - 0.5));
	const x0 = Math.floor(sourceX);
	const y0 = Math.floor(sourceY);
	const x1 = Math.min(width - 1, x0 + 1);
	const y1 = Math.min(height - 1, y0 + 1);
	const fx = sourceX - x0;
	const fy = sourceY - y0;
	const p00 = (y0 * width + x0) * 3;
	const p10 = (y0 * width + x1) * 3;
	const p01 = (y1 * width + x0) * 3;
	const p11 = (y1 * width + x1) * 3;
	const channels = [0, 0, 0];
	for (let channel = 0; channel < 3; channel++) {
		const top = rgb[p00 + channel] * (1 - fx) + rgb[p10 + channel] * fx;
		const bottom = rgb[p01 + channel] * (1 - fx) + rgb[p11 + channel] * fx;
		channels[channel] = top * (1 - fy) + bottom * fy;
	}

	return channels;
}

function cardQuad(condition, random) {
	const width = CARD_WIDTH;
	const height = CARD_HEIGHT;
	if (
		condition.rotation === 0 &&
		condition.shift === 0 &&
		condition.perspective === 0 &&
		condition.scale === 1
	) {
		return [
			[0, 0],
			[width, 0],
			[width, height],
			[0, height],
		];
	}
	const centerX = width / 2;
	const centerY = height / 2;
	const sign = () => (random() < 0.5 ? -1 : 1);
	const rotation = (condition.rotation * sign() * Math.PI) / 180;
	const scale = condition.scale * (0.98 + random() * 0.04);
	const shiftX = condition.shift * (random() * 2 - 1);
	const shiftY = condition.shift * (random() * 2 - 1);
	const perspective = condition.perspective * sign() * (0.6 + random() * 0.4);

	const base = [
		[-width / 2, -height / 2],
		[width / 2, -height / 2],
		[width / 2, height / 2],
		[-width / 2, height / 2],
	];
	const cos = Math.cos(rotation);
	const sin = Math.sin(rotation);

	return base.map(([x, y], index) => {
		const top = index < 2;
		const perspectiveScale = 1 + (top ? perspective : -perspective);
		const scaledX = x * scale * perspectiveScale;
		const scaledY = y * scale;
		const rotatedX = scaledX * cos - scaledY * sin;
		const rotatedY = scaledX * sin + scaledY * cos;

		return [centerX + shiftX + rotatedX, centerY + shiftY + rotatedY];
	});
}

function applyBlur(rgb, width, height, passes) {
	let current = rgb;
	for (let pass = 0; pass < passes; pass++) {
		const horizontal = new Float32Array(current.length);
		for (let y = 0; y < height; y++) {
			const row = y * width * 3;
			for (let x = 0; x < width; x++) {
				for (let channel = 0; channel < 3; channel++) {
					let sum = 0;
					let weight = 0;
					for (let offset = -2; offset <= 2; offset++) {
						const sampleX = Math.min(width - 1, Math.max(0, x + offset));
						const weights = [1, 4, 6, 4, 1];
						const w = weights[offset + 2];
						sum += current[row + sampleX * 3 + channel] * w;
						weight += w;
					}
					horizontal[row + x * 3 + channel] = sum / weight;
				}
			}
		}
		const vertical = new Float32Array(current.length);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				for (let channel = 0; channel < 3; channel++) {
					let sum = 0;
					let weight = 0;
					for (let offset = -2; offset <= 2; offset++) {
						const sampleY = Math.min(height - 1, Math.max(0, y + offset));
						const w = [1, 4, 6, 4, 1][offset + 2];
						sum += horizontal[(sampleY * width + x) * 3 + channel] * w;
						weight += w;
					}
					vertical[(y * width + x) * 3 + channel] = sum / weight;
				}
			}
		}
		current = vertical;
	}

	return current;
}

function renderCondition(cardRgb, cardWidth, cardHeight, conditionName, seedText) {
	const condition = CONDITIONS[conditionName];
	if (condition === undefined) {
		throw new Error(`Unknown condition: ${conditionName}`);
	}
	const random = mulberry32(hashString(seedText));
	const width = CARD_WIDTH;
	const height = CARD_HEIGHT;
	const quad = cardQuad(condition, random);
	const homography = homographyFromDestToUnit(quad);
	const minX = Math.max(0, Math.floor(Math.min(...quad.map(point => point[0]))));
	const maxX = Math.min(width - 1, Math.ceil(Math.max(...quad.map(point => point[0]))));
	const minY = Math.max(0, Math.floor(Math.min(...quad.map(point => point[1]))));
	const maxY = Math.min(height - 1, Math.ceil(Math.max(...quad.map(point => point[1]))));

	const background = {
		r: 42 + random() * 28,
		g: 34 + random() * 20,
		b: 28 + random() * 18,
	};
	const pixels = new Float32Array(width * height * 3);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const offset = (y * width + x) * 3;
			const vignette = 1 - 0.22 * Math.hypot(x / width - 0.5, y / height - 0.5);
			const grain = (random() - 0.5) * 9;
			pixels[offset] = background.r * vignette + grain;
			pixels[offset + 1] = background.g * vignette + grain;
			pixels[offset + 2] = background.b * vignette + grain;
		}
	}

	for (let y = minY; y <= maxY; y++) {
		for (let x = minX; x <= maxX; x++) {
			const [u, v] = mapPoint(homography, x + 0.5, y + 0.5);
			if (u < 0 || u > 1 || v < 0 || v > 1) {
				continue;
			}
			const color = sampleBilinear(cardRgb, cardWidth, cardHeight, u, v);
			const offset = (y * width + x) * 3;
			pixels[offset] = color[0];
			pixels[offset + 1] = color[1];
			pixels[offset + 2] = color[2];
		}
	}

	let current = pixels;
	if (condition.blur > 0) {
		current = applyBlur(current, width, height, condition.blur);
	}
	if (condition.glare > 0) {
		const phase = 0.38 + random() * 0.14;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const offset = (y * width + x) * 3;
				const diagonal = (x / width) * 0.9 + (y / height) * 0.5;
				const band = Math.exp(-(((diagonal - phase) / 0.18) ** 2));
				const amount = Math.min(0.85, condition.glare * band + condition.glare * 0.12);
				for (let channel = 0; channel < 3; channel++) {
					current[offset + channel] = current[offset + channel] * (1 - amount) + 255 * amount;
				}
			}
		}
	}

	const output = new Uint8Array(width * height * 3);
	const noiseRandom = mulberry32(hashString(`${seedText}:noise`));
	for (let index = 0; index < output.length; index++) {
		const channel = index % 3;
		const grain = (noiseRandom() - 0.5) * 2 * condition.noise;
		let value = current[index];
		value = (value - 128) * condition.contrast + 128;
		value *= condition.brightness;
		value += grain;
		if (channel === 0) {
			// Slight warm tint on low-light frames, like an indoor lamp.
			value += condition.brightness < 0.8 ? 4 : 0;
		}
		output[index] = Math.min(255, Math.max(0, Math.round(value)));
	}

	return output;
}

export { CONDITIONS, renderCondition };
