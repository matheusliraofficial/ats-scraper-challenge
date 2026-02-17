export interface CrtShResponse {
  /**
   * @description The issuer CA ID
   * @example "123456"
   */
  issuer_ca_id: string;

  /**
   * @description The issuer name
   * @example "Example Inc."
   */
  issuer_name: string;

  /**
   * @description The common name
   * @example "example.com"
   */
  common_name: string;

  /**
   * @description The name value
   * @example "example.com"
   */
  name_value: string;

  /**
   * @description The ID
   * @example 123456
   */
  id: number;

  /**
   * @description The entry timestamp
   * @example "2026-01-01"
   */
  entry_timestamp: string;

  /**
   * @description The not before
   * @example "2026-01-01"
   */
  not_before: string;

  /**
   * @description The not after
   * @example "2026-01-01"
   */
  not_after: string;

  /**
   * @description The serial number
   * @example "123456"
   */
  serial_number: string;

  /**
   * @description The result count
   * @example 123456
   */
  result_count: number;
}
