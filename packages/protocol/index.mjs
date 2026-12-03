import { encodeAbiParameters, keccak256, stringToHex } from 'viem';

export const chainId = 43113;

export function normalizeRequirements(input) {
  const country = input?.country?.trim?.().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || !Number.isSafeInteger(input.days) ||
      input.days < 1 || input.days > 365 || !Number.isSafeInteger(input.dataGB) ||
      input.dataGB < 1 || input.dataGB > 1000) {
    throw new RangeError('Expected an ISO country code, 1–365 days and 1–1000 GB');
  }
  return { country, days: input.days, dataGB: input.dataGB };
}

export function hashTerms(input) {
  const { country, days, dataGB } = normalizeRequirements(input);
  return keccak256(encodeAbiParameters(
    [{type:'bytes2'}, {type:'uint256'}, {type:'uint256'}],
    [stringToHex(country), BigInt(days), BigInt(dataGB)]
  ));
}

const quoteFields = [
  ['taskId', 'bytes32'], ['termsHash', 'bytes32'], ['seller', 'address'],
  ['payout', 'address'], ['sellerNet', 'uint256'], ['platformFee', 'uint256'],
  ['expiry', 'uint256']
].map(([name, type]) => ({ name, type }));

export function quoteTypedData(vaultAddress, quote) {
  const message = Object.fromEntries(quoteFields.map(({name, type}) =>
    [name, type === 'uint256' ? BigInt(quote[name]) : quote[name]]));
  return {
    domain: { name: 'OldubittiVault', version: '1', chainId, verifyingContract: vaultAddress },
    types: { Quote: quoteFields }, primaryType: 'Quote', message
  };
}
