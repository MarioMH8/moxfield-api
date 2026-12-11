import type { ContractKey, ContractResponse } from '../api/contracts';

/**
 * Turns an endpoint request into its parsed (and, in the strict entrypoint,
 * validated) response. `moxfield-api` and `moxfield-api/strict` expose the same
 * API because they differ only in the implementation of this interface.
 */
export interface ResponseReader {
	json<Contract extends ContractKey>(
		contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>>;
	text(url: string, init?: RequestInit): Promise<string>;
}
