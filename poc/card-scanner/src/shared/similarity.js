function normalizeVector(vector) {
	let sum = 0;
	for (const value of vector) {
		sum += value * value;
	}
	const length = Math.sqrt(sum) || 1;

	return Float32Array.from(vector, value => value / length);
}

function cosineSimilarity(left, right) {
	let dot = 0;
	for (let index = 0; index < left.length; index++) {
		dot += left[index] * right[index];
	}

	return dot;
}

export { cosineSimilarity, normalizeVector };
