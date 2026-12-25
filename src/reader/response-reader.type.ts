import type { ContractKey, ContractResponse } from '../api/contracts';
import type { TextResponseOptions } from '../fetcher';
import type { InputContractKey } from '../schemas/input/contract-names';

/**
 * Turns an endpoint request into its parsed (and, in the strict entrypoint,
 * validated) response. `moxfield-api` and `moxfield-api/strict` expose the same
 * API because they differ only in the implementation of this interface.
 */
export interface ResponseReader {
	/**
	 * Sends a request whose success carries no body (`204 No Content`, a
	 * logout) and resolves with nothing instead of parsing it.
	 */
	empty<Contract extends ContractKey>(
		contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>>;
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
	text(url: string, init?: RequestInit, options?: TextResponseOptions): Promise<string>;
	/**
	 * Validates the inputs of a call before its request is sent. The default
	 * entrypoint accepts them as written; `moxfield-api/strict` parses them with
	 * the Zod contract of the method.
	 */
	validateInput(contract: InputContractKey, value: unknown): void;
}
