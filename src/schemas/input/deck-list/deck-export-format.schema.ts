import { z } from 'zod';

const DeckExportFormatSchema = z.enum(['full', 'mtga', 'mtgo', 'plaintext']);

export default DeckExportFormatSchema;
