// Hash thresholds follow Moxfield's scanner worker (max Hamming distance 56 and
// at least 10 bits of margin over the runner-up). Real camera crops of cards
// lying on a table also hit clean matches around 68-74 bits with a larger margin,
// so we add a second, slightly wider gate that still rejects the noisy clicks.
const HASH_MAX_DISTANCE = 56;
const HASH_MIN_MARGIN = 10;
const HASH_EXTENDED_MAX_DISTANCE = 76;
const HASH_EXTENDED_MIN_MARGIN = 16;
const HYBRID_OCR_MIN = 0.45;

function isHashMatchAccepted(distance, margin) {
	return (
		(distance <= HASH_MAX_DISTANCE && margin >= HASH_MIN_MARGIN) ||
		(distance <= HASH_EXTENDED_MAX_DISTANCE && margin >= HASH_EXTENDED_MIN_MARGIN)
	);
}

export {
	HASH_EXTENDED_MAX_DISTANCE,
	HASH_EXTENDED_MIN_MARGIN,
	HASH_MAX_DISTANCE,
	HASH_MIN_MARGIN,
	HYBRID_OCR_MIN,
	isHashMatchAccepted,
};
