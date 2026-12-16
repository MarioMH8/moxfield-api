// Hash thresholds follow Moxfield's scanner worker (max Hamming distance 56 and
// at least 10 bits of margin over the runner-up). The OCR threshold is tuned on
// the POC's tune split (0.45); see RESULTS.md.
const HASH_MAX_DISTANCE = 56;
const HASH_MIN_MARGIN = 10;
const HYBRID_OCR_MIN = 0.45;

export { HASH_MAX_DISTANCE, HASH_MIN_MARGIN, HYBRID_OCR_MIN };
