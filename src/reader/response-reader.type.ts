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
	/**
	 * Validates a payload that was already fetched outside the reader against
	 * the contract of its endpoint. The session bootstraps itself (it owns the
	 * refresh cookie), so the startup answer still goes through the strict
	 * schema.
	 */
	parse<Contract extends ContractKey>(contract: Contract, value: unknown): ContractResponse<Contract>;
	text(url: string, init?: RequestInit): Promise<string>;
}
