import {
  isLegacyRequest,
  upgradeLegacyRequest,
  hashLegacyEsimTerms,
} from "./legacy-terms.mjs";
export { hashLegacyEsimTerms };
import { keccak256, stringToHex } from "viem";

export const chainId = 43113;

const isRecord = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype ||
    Object.getPrototypeOf(value) === null);
const hasOnly = (obj, keys) =>
  Object.keys(obj).every((key) => keys.includes(key)) &&
  Object.getOwnPropertySymbols(obj).length === 0;

/** Normalize user intent into a deterministic, bounded, product-independent record. */
export function normalizeRequirements(input) {
  if (!isRecord(input)) throw new RangeError("requirements must be an object");
  if (isLegacyRequest(input)) return upgradeLegacyRequest(input);
  if (
    !hasOnly(input, [
      "category",
      "description",
      "constraints",
      "maxDeliverySeconds",
    ])
  )
    throw new RangeError("unknown requirement field");
  if (
    typeof input.category !== "string" ||
    !/^[a-z][a-z0-9-]{0,63}$/.test(input.category)
  )
    throw new RangeError("invalid category");
  if (
    typeof input.description !== "string" ||
    !input.description.trim() ||
    input.description.length > 512
  )
    throw new RangeError("invalid description");
  if (
    !isRecord(input.constraints) ||
    Object.getOwnPropertySymbols(input.constraints).length ||
    Object.keys(input.constraints).length > 32
  )
    throw new RangeError("invalid constraints");
  const constraints = {};
  for (const k of Object.keys(input.constraints).sort()) {
    if (
      !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k) ||
      k === "constructor" ||
      k === "prototype"
    )
      throw new RangeError("invalid constraint key");
    const value = input.constraints[k];
    if (typeof value === "string") {
      if (!value.trim() || value.length > 256)
        throw new RangeError("invalid constraint value");
      constraints[k] = value.trim();
    } else if (typeof value === "boolean" || Number.isSafeInteger(value))
      constraints[k] = value;
    else
      throw new RangeError(
        "constraint values must be strings, booleans or safe integers",
      );
  }
  const result = {
    category: input.category,
    description: input.description.trim(),
    constraints,
  };
  if ("maxDeliverySeconds" in input) {
    if (
      !Number.isSafeInteger(input.maxDeliverySeconds) ||
      input.maxDeliverySeconds <= 0
    )
      throw new RangeError("invalid maxDeliverySeconds");
    result.maxDeliverySeconds = input.maxDeliverySeconds;
  }
  return result;
}

export function hashTerms(input) {
  return keccak256(
    stringToHex(
      `OldubittiTerms:v2:${JSON.stringify(normalizeRequirements(input))}`,
    ),
  );
}

/** Restore the terms originally signed, including reservations created before v2. */
export function readStoredTerms(raw, version) {
  const requirements = normalizeRequirements(raw);
  const termsVersion =
    version ?? (isLegacyRequest(raw) ? "legacy-esim-v1" : "canonical-v2");
  if (termsVersion === "canonical-v2")
    return {
      requirements,
      termsVersion,
      digest: hashTerms(requirements),
      legacyProduct: false,
    };
  if (termsVersion !== "legacy-esim-v1")
    throw new RangeError("unknown terms version");
  return {
    requirements,
    termsVersion,
    digest: hashLegacyEsimTerms(requirements),
    legacyProduct: true,
  };
}

const quoteFields = [
  ["taskId", "bytes32"],
  ["termsHash", "bytes32"],
  ["seller", "address"],
  ["payout", "address"],
  ["sellerNet", "uint256"],
  ["platformFee", "uint256"],
  ["expiry", "uint256"],
].map(([name, type]) => ({ name, type }));

export function quoteTypedData(vaultAddress, quote) {
  const message = Object.fromEntries(
    quoteFields.map(({ name, type }) => [
      name,
      type === "uint256" ? BigInt(quote[name]) : quote[name],
    ]),
  );
  return {
    domain: {
      name: "OldubittiVault",
      version: "1",
      chainId,
      verifyingContract: vaultAddress,
    },
    types: { Quote: quoteFields },
    primaryType: "Quote",
    message,
  };
}
