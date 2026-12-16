function normalizeText(value) {
	return value
		.normalize('NFD')
		.replaceAll(/[\u0300-\u036F]/g, '')
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, '');
}

function levenshtein(left, right) {
	if (left === right) {
		return 0;
	}
	if (left.length === 0) {
		return right.length;
	}
	if (right.length === 0) {
		return left.length;
	}

	let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
	let current = new Array(right.length + 1).fill(0);

	for (let leftIndex = 1; leftIndex <= left.length; leftIndex++) {
		current[0] = leftIndex;
		for (let rightIndex = 1; rightIndex <= right.length; rightIndex++) {
			const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
			current[rightIndex] = Math.min(
				current[rightIndex - 1] + 1,
				previous[rightIndex] + 1,
				previous[rightIndex - 1] + cost
			);
		}
		[previous, current] = [current, previous];
	}

	return previous[right.length];
}

function similarity(left, right) {
	const longer = Math.max(left.length, right.length);
	if (longer === 0) {
		return 0;
	}

	return 1 - levenshtein(left, right) / longer;
}

function bestNameMatch(text, names) {
	const lines = text
		.split(/\r?\n/)
		.map(line => line.trim())
		.filter(line => line.length >= 2);
	const candidates = lines.length > 0 ? lines : [text];
	let bestIndex = -1;
	let bestScore = 0;

	for (const [index, name] of names.entries()) {
		const aliases = name.split('//').map(part => normalizeText(part));
		for (const rawLine of candidates) {
			const normalizedLine = normalizeText(rawLine);
			if (normalizedLine.length === 0) {
				continue;
			}
			for (const alias of aliases) {
				if (alias.length === 0) {
					continue;
				}
				const score = similarity(normalizedLine, alias);
				if (score > bestScore) {
					bestScore = score;
					bestIndex = index;
				}
			}
		}
	}

	return { index: bestIndex, score: bestScore };
}

export { bestNameMatch, levenshtein, normalizeText, similarity };
