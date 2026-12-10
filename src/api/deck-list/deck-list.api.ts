import { z } from 'zod';
import { createZodFetcher } from 'zod-fetch';

import createMoxfieldFetcher, { createMoxfieldTextFetcher } from '../../fetcher';
import type { DeckListType } from '../../schema';
import { DeckListSchema } from '../../schema';
import API_BASE_URL from '../base-url';

const MOXFIELD_DECK_URL_PREFIX = 'https://moxfield.com/decks/';
const MOXFIELD_DECK_URL_PREFIX_WWW = 'https://www.moxfield.com/decks/';
const deckListIdSchema = z.coerce
	.string()
	.describe('DeckList id')
	.transform(value => {
		const parsed = z.url().safeParse(value);
		if (parsed.error) {
			return value;
		}
		const url = parsed.data;
		if (url.startsWith(MOXFIELD_DECK_URL_PREFIX) || url.startsWith(MOXFIELD_DECK_URL_PREFIX_WWW)) {
			const replaced = url.replace(MOXFIELD_DECK_URL_PREFIX, '').replace(MOXFIELD_DECK_URL_PREFIX_WWW, '');
			const split = replaced.split('/');

			// eslint-disable-next-line typescript/non-nullable-type-assertion-style
			return split.at(0) as string;
		}

		return parsed.data;
	});

const DECK_EXPORT_FORMATS = ['full', 'plaintext', 'mtga', 'mtgo'] as const;
const deckExportFormatSchema = z.enum(DECK_EXPORT_FORMATS).describe('Deck export format');
type DeckExportFormat = z.infer<typeof deckExportFormatSchema>;

const fetchWithZod = createZodFetcher(createMoxfieldFetcher());
const fetchText = createMoxfieldTextFetcher();

class DeckListApi {
	/**
	 * Exports a deck as text in one of Moxfield's built-in formats.
	 *
	 * Accepts a public deck id or a Moxfield deck URL, like `findById`. The deck is
	 * resolved first because the export endpoint needs the deck's `exportId`, so
	 * each call costs two requests. The raw `text/plain` body is returned verbatim.
	 *
	 * @param idOrUrl Public deck id (`oEWXWHM5eEGMmopExLWRCA`) or deck URL.
	 * @param format `full`, `plaintext`, `mtga` or `mtgo`.
	 * @throws {MoxfieldError} `404` for an unknown deck or a deck without an export id.
	 */
	async export(idOrUrl: string, format: DeckExportFormat): Promise<string> {
		const publicId = deckListIdSchema.parse(idOrUrl);
		const parsedFormat = deckExportFormatSchema.parse(format);
		const deck = await this.findById(publicId);
		const parameters = new URLSearchParams({ exportId: deck.exportId, format: parsedFormat });

		return fetchText(`${API_BASE_URL}/v2/decks/all/${encodeURIComponent(publicId)}/export?${parameters}`, {
			method: 'GET',
		});
	}

	async findById(id: string): Promise<DeckListType> {
		const parsed = deckListIdSchema.parse(id);

		return fetchWithZod(DeckListSchema, `${API_BASE_URL}/v3/decks/all/${parsed}`, {
			method: 'GET',
		});
	}
}

export default DeckListApi;
export type { DeckExportFormat };
