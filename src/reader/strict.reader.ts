import type { ContractKey, ContractResponse } from '../api/contracts';
import type { RequestAuthenticator } from '../auth/auth.type';
import type { EmptyFetcherType, FetcherType, TextFetcherType } from '../fetcher';
import { MoxfieldFetcher } from '../fetcher';
import INPUT_CONTRACTS from '../schemas/input/contracts';
import CONTRACT_SCHEMAS from './contract-schemas';
import type { ResponseReader } from './response-reader.type';

/**
 * Reader behind `moxfield-api/strict`: same requests, but every response is
 * parsed against the zod schema registered for the endpoint.
 */
export default class StrictReader implements ResponseReader {
	private readonly emptyFetcher: EmptyFetcherType;
	private readonly jsonFetcher: FetcherType;
	private readonly textFetcher: TextFetcherType;

	constructor(
		fetcher: FetcherType = fetch,
		authenticator?: RequestAuthenticator,
		private readonly schemas: typeof CONTRACT_SCHEMAS = CONTRACT_SCHEMAS,
		headers?: Record<string, string>
	) {
		this.emptyFetcher = MoxfieldFetcher.empty(fetcher, authenticator, headers);
		this.jsonFetcher = MoxfieldFetcher.json(fetcher, { authenticator, headers });
		this.textFetcher = MoxfieldFetcher.text(fetcher, authenticator, headers);
	}

	async empty<Contract extends ContractKey>(
		contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>> {
		await this.emptyFetcher(url, init);

		// The endpoint promises no body, so the schema of its contract is `void`.
		return this.schemas[contract].parse(undefined);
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

	async text(url: string, init?: RequestInit, options?: Parameters<TextFetcherType>[2]): Promise<string> {
		return this.textFetcher(url, init, options);
	}

	validateInput(contract: string, value: unknown): void {
		const schemas: Record<string, undefined | { parse: (input: unknown) => unknown }> = INPUT_CONTRACTS;
		const schema = schemas[contract];
		if (schema === undefined) {
			throw new Error(`Unknown input contract: ${contract}`);
		}

		schema.parse(value);
	}
}
