import type { ContractKey, ContractResponse } from '../api/contracts';
import type { RequestAuthenticator } from '../auth/auth.type';
import type { EmptyFetcherType, FetcherType, TextFetcherType } from '../fetcher';
import { MoxfieldFetcher } from '../fetcher';
import DATE_KEYS from '../schemas/output/date-keys';
import type { ResponseReader } from './response-reader.type';

/**
 * Reader behind the default entrypoint: parses the body and trusts the schema.
 * Moxfield timestamps are strings on the wire, so they are rebuilt into `Date`
 * while parsing; the keys come from the schemas that declare them.
 */
export default class JsonReader implements ResponseReader {
	private readonly emptyFetcher: EmptyFetcherType;
	private readonly jsonFetcher: FetcherType;
	private readonly textFetcher: TextFetcherType;

	constructor(fetcher: FetcherType = fetch, authenticator?: RequestAuthenticator, headers?: Record<string, string>) {
		this.emptyFetcher = MoxfieldFetcher.empty(fetcher, authenticator, headers);
		this.jsonFetcher = MoxfieldFetcher.json(fetcher, {
			authenticator,
			headers,
			reviver: (key, value) => JsonReader.reviveDate(key, value),
		});
		this.textFetcher = MoxfieldFetcher.text(fetcher, authenticator, headers);
	}

	/**
	 * Rebuilds the date fields of a payload that was not parsed by the reader.
	 * The startup answer arrives from the session, which owns the refresh cookie,
	 * so its timestamps still have to become `Date` like every other response of
	 * the default entrypoint.
	 */
	private static revive(value: unknown): unknown {
		if (value instanceof Date) {
			return value;
		}
		if (Array.isArray(value)) {
			return value.map(entry => this.revive(entry));
		}
		if (typeof value !== 'object' || value === null) {
			return value;
		}

		return Object.fromEntries(
			Object.entries(value).map(([key, entry]) => [
				key,
				DATE_KEYS.has(key) && !(entry instanceof Date) ? new Date(String(entry)) : this.revive(entry),
			])
		);
	}

	private static reviveDate(key: string, value: unknown): unknown {
		return typeof value === 'string' && DATE_KEYS.has(key) ? new Date(value) : value;
	}

	async empty<Contract extends ContractKey>(
		_contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>> {
		// A successful response here has no body to read or validate.
		await this.emptyFetcher(url, init);

		return undefined as ContractResponse<Contract>;
	}

	async json<Contract extends ContractKey>(
		_contract: Contract,
		url: string,
		init?: RequestInit
	): Promise<ContractResponse<Contract>> {
		// The contract is a compile-time promise only: this entrypoint does not validate.
		return (await this.jsonFetcher(url, init)) as unknown as ContractResponse<Contract>;
	}

	parse<Contract extends ContractKey>(_contract: Contract, value: unknown): ContractResponse<Contract> {
		// The contract is a compile-time promise only: this entrypoint does not validate.
		return JsonReader.revive(value) as ContractResponse<Contract>;
	}

	async text(url: string, init?: RequestInit, options?: Parameters<TextFetcherType>[2]): Promise<string> {
		return this.textFetcher(url, init, options);
	}

	validateInput(_contract: string, _value: unknown): void {
		// The default entrypoint validates nothing beyond the API defensive checks.
	}
}
