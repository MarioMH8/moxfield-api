import { z } from 'zod';

/**
 * Query options of `POST /preferred-printings/import-from-collection`:
 * `clearExisting` replaces the current preferred printings when true.
 */
const PreferredPrintingsImportOptionsSchema = z.strictObject({
	clearExisting: z.boolean().optional().describe('Replace the current preferred printings when true.'),
});

export default PreferredPrintingsImportOptionsSchema;
