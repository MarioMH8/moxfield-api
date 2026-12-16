// Normalized regions of a card crop. The title strip is the name line; the art
// crop leaves the frame and rules text out so a generic image embedding focuses
// on the illustration.
const TITLE_REGION = { x: 0.03, y: 0.025, width: 0.78, height: 0.13 };
const ART_REGION = { x: 0.08, y: 0.1, width: 0.84, height: 0.45 };

const CARD_WIDTH = 315;
const CARD_HEIGHT = 439;

export { ART_REGION, CARD_HEIGHT, CARD_WIDTH, TITLE_REGION };
