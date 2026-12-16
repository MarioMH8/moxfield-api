// Parser for Moxfield's public scanner index (`MXSI` v3). The format is the one
// their Web Worker reads in `/scanner/v3/scanner-index.<hash>.bin`: a table of
// card names, sets and collector numbers plus 256-bit DCT hashes and the
// printings each hash belongs to.

function align4(value) {
	return (value + 3) & ~3;
}

function parseMoxfieldIndex(buffer) {
	if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 28) {
		throw new Error('El índice de Moxfield es demasiado corto');
	}
	const bytes = new Uint8Array(buffer);
	const view = new DataView(buffer);
	const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
	if (magic !== 'MXSI') {
		throw new Error(`Formato de índice de Moxfield inválido: ${magic}`);
	}
	const version = view.getUint16(4, true);
	const hashWords = view.getUint16(6, true);
	if (version !== 3 || hashWords !== 8) {
		throw new Error(`Versión de índice de Moxfield no soportada: v${version}/${hashWords}`);
	}
	const entryCount = view.getUint32(8, true);
	const nameCount = view.getUint32(12, true);
	const buildDateSeconds = view.getUint32(16, true);
	const nameTableBytes = view.getUint32(20, true);
	const newestSetLength = view.getUint16(24, true);
	if (entryCount === 0 || entryCount > 1_000_000 || nameCount === 0 || nameCount > 1_000_000) {
		throw new Error('El índice de Moxfield tiene contadores fuera de rango');
	}

	const decoder = new TextDecoder();
	const newestSet = decoder.decode(bytes.subarray(28, 28 + newestSetLength));
	const nameTableStart = 28 + newestSetLength;
	const names = decoder.decode(bytes.subarray(nameTableStart, nameTableStart + nameTableBytes)).split('\n');
	if (names.length !== nameCount) {
		throw new Error('La tabla de nombres del índice no coincide con su cabecera');
	}

	const sectionStart = align4(nameTableStart + nameTableBytes);
	const setsBytes = view.getUint32(sectionStart, true);
	const collectorNumbersBytes = view.getUint32(sectionStart + 4, true);
	const printingCount = view.getUint32(sectionStart + 8, true);
	if (printingCount < entryCount || printingCount > 4_000_000) {
		throw new Error('El índice de Moxfield tiene impresiones fuera de rango');
	}
	const setsStart = sectionStart + 12;
	const sets = decoder.decode(bytes.subarray(setsStart, setsStart + setsBytes)).split('\n');
	const collectorNumbersStart = setsStart + setsBytes;
	const collectorNumbers = decoder
		.decode(bytes.subarray(collectorNumbersStart, collectorNumbersStart + collectorNumbersBytes))
		.split('\n');

	const countsStart = align4(collectorNumbersStart + collectorNumbersBytes);
	const nameCounts = new Uint16Array(buffer, countsStart, nameCount);
	const nameStarts = new Uint32Array(nameCount + 1);
	for (let index = 0; index < nameCount; index++) {
		nameStarts[index + 1] = nameStarts[index] + nameCounts[index];
	}
	if (nameStarts[nameCount] !== entryCount) {
		throw new Error('El índice de Moxfield relaciona mal nombres y hashes');
	}

	const hashesStart = align4(countsStart + 2 * nameCount);
	const hashes = new Uint32Array(buffer, hashesStart, 8 * entryCount);
	const nameIndexes = new Uint32Array(entryCount);
	for (let index = 0; index < nameCount; index++) {
		nameIndexes.fill(index, nameStarts[index], nameStarts[index + 1]);
	}

	const printingCountsStart = hashesStart + 8 * entryCount * 4;
	const printingCounts = new Uint16Array(buffer, printingCountsStart, entryCount);
	const printingStarts = new Uint32Array(entryCount + 1);
	for (let index = 0; index < entryCount; index++) {
		printingStarts[index + 1] = printingStarts[index] + printingCounts[index];
	}
	if (printingStarts[entryCount] !== printingCount) {
		throw new Error('El índice de Moxfield relaciona mal hashes e impresiones');
	}

	const printingsStart = align4(printingCountsStart + 2 * entryCount);
	const printings = new Uint16Array(buffer, printingsStart, 2 * printingCount);
	const expectedEnd = printingsStart + 4 * printingCount;
	if (expectedEnd !== buffer.byteLength) {
		throw new Error('La longitud del índice de Moxfield no coincide con sus secciones');
	}

	return {
		buildDate: new Date(buildDateSeconds * 1000),
		collectorNumbers,
		entryCount,
		hashes,
		nameCount,
		nameIndexes,
		names,
		nameStarts,
		newestSet,
		printingCount,
		printings,
		printingStarts,
		sets,
		version,
	};
}

export { parseMoxfieldIndex };
