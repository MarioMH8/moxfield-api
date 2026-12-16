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

function boundedLevenshtein(left, right, previous, current) {
	if (left === right) {
		return 0;
	}
	if (left.length === 0) {
		return right.length;
	}
	if (right.length === 0) {
		return left.length;
	}
	for (let index = 0; index <= right.length; index++) {
		previous[index] = index;
	}
	for (let leftIndex = 1; leftIndex <= left.length; leftIndex++) {
		current[0] = leftIndex;
		for (let rightIndex = 1; rightIndex <= right.length; rightIndex++) {
			const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
			const insertion = current[rightIndex - 1] + 1;
			const deletion = previous[rightIndex] + 1;
			const substitution = previous[rightIndex - 1] + cost;
			current[rightIndex] = insertion < deletion ? (insertion < substitution ? insertion : substitution) : deletion < substitution ? deletion : substitution;
		}
		[previous, current] = [current, previous];
	}

	return previous[right.length];
}

function createNameMatcher(names) {
	const entries = names.map((name, index) => {
		const fullName = normalizeText(name);
		const aliases = fullName.length > 0 ? [fullName] : [];
		if (name.includes('//')) {
			for (const part of name.split('//')) {
				const alias = normalizeText(part);
				if (alias.length >= 5) {
					aliases.push(alias);
				}
			}
		}

		return { aliases: [...new Set(aliases)], index };
	});
	let maxLength = 1;
	for (const entry of entries) {
		for (const alias of entry.aliases) {
			maxLength = Math.max(maxLength, alias.length);
		}
	}
	let previous = new Int32Array(maxLength + 1);
	let current = new Int32Array(maxLength + 1);

	return function matchName(text) {
		const lines = text
			.split(/\r?\n/)
			.map(line => normalizeText(line))
			.filter(line => line.length >= 2);
		const candidates = lines.length > 0 ? lines : [normalizeText(text)].filter(line => line.length > 0);
		let bestIndex = -1;
		let bestScore = 0;
		let bestTextLength = 0;

		for (const normalizedLine of candidates) {
			for (const entry of entries) {
				for (const alias of entry.aliases) {
					const longest = Math.max(normalizedLine.length, alias.length);
					if (longest === 0 || Math.abs(normalizedLine.length - alias.length) > longest * 0.7) {
						continue;
					}
					if (previous.length <= longest) {
						previous = new Int32Array(longest + 1);
						current = new Int32Array(longest + 1);
					}
					const distance = boundedLevenshtein(normalizedLine, alias, previous, current);
					const score = 1 - distance / longest;
					if (score > bestScore) {
						bestScore = score;
						bestIndex = entry.index;
						bestTextLength = normalizedLine.length;
					}
				}
			}
		}

		return { index: bestIndex, score: bestScore, textLength: bestTextLength };
	};
}

function bestNameMatch(text, names) {
	return createNameMatcher(names)(text);
}

export { bestNameMatch, createNameMatcher, levenshtein, normalizeText, similarity };
