import { encodeAbiParameters, keccak256, stringToHex } from "viem";

export const isLegacyRequest = (input) =>
  input &&
  ["country", "days", "dataGB"].some((key) => Object.hasOwn(input, key));

export function upgradeLegacyRequest(input) {
  if (
    Object.keys(input).sort().join(",") !== "country,dataGB,days" ||
    Object.getOwnPropertySymbols(input).length
  )
    throw new RangeError("unknown legacy requirement");
  const country =
    typeof input.country === "string" ? input.country.trim().toUpperCase() : "";
  if (
    !/^[A-Z]{2}$/.test(country) ||
    !Number.isSafeInteger(input.days) ||
    input.days < 1 ||
    input.days > 365 ||
    !Number.isSafeInteger(input.dataGB) ||
    input.dataGB < 1 ||
    input.dataGB > 1000
  )
    throw new RangeError("invalid legacy eSIM requirement");
  return {
    category: "esim",
    description: "eSIM mobile data",
    constraints: { country, dataGB: input.dataGB, days: input.days },
  };
}

export function hashLegacyEsimTerms(input) {
  const r = isLegacyRequest(input) ? upgradeLegacyRequest(input) : input;
  if (
    !r ||
    Object.keys(r).sort().join(",") !== "category,constraints,description" ||
    r.category !== "esim" ||
    r.description !== "eSIM mobile data"
  )
    throw new RangeError("not a legacy eSIM requirement");
  const { country, days, dataGB } = upgradeLegacyRequest(
    r.constraints,
  ).constraints;
  if (country !== r.constraints.country)
    throw new RangeError("not a canonical legacy eSIM requirement");
  return keccak256(
    encodeAbiParameters(
      [{ type: "bytes2" }, { type: "uint256" }, { type: "uint256" }],
      [stringToHex(country), BigInt(days), BigInt(dataGB)],
    ),
  );
}
