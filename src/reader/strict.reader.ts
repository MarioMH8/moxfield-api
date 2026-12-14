import type { ContractKey, ContractResponse } from '../api/contracts';
import type { RequestAuthenticator } from '../auth/auth.type';
import type { FetcherType, TextFetcherType } from '../fetcher';
import createMoxfieldFetcher, { createMoxfieldTextFetcher } from '../fetcher';
import CONTRACT_SCHEMAS from './contract-schemas';
import type { ResponseReader } from './response-reader.type';

/**
 * Reader behind `moxfield-api/strict`: same requests, but every response is
 * parsed against the zod schema registered for the endpoint.
 */
export default class StrictReader implements ResponseReader {
	private readonly jsonFetcher: FetcherType;
	private readonly textFetcher: TextFetcherType;

	constructor(
		fetcher: FetcherType = fetch,
		authenticator?: RequestAuthenticator,
		private readonly schemas: typeof CONTRACT_SCHEMAS = CONTRACT_SCHEMAS
	) {
		this.jsonFetcher = createMoxfieldFetcher(fetcher, { authenticator });
		this.textFetcher = createMoxfieldTextFetcher(fetcher, authenticator);
	}

	async json<Contract extends ContractKey>(
		contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>> {
		return this.schemas[contract].parse(await this.jsonFetcher(url, init));
	}

	parse<Contract extends ContractKey>(contract: Contract, value: unknown): ContractResponse<Contract> {
		return this.schemas[contract].parse(value);
	}

	async text(url: string, init?: RequestInit): Promise<string> {
		return this.textFetcher(url, init);
	}
}
