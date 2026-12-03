const knownConstraints = new Set(["country", "days", "dataGB"]);
const legacyKeys = ["country", "dataGB", "days"];
const sameKeys = (object, keys) =>
  object &&
  typeof object === "object" &&
  !Array.isArray(object) &&
  JSON.stringify(Object.keys(object).sort()) ===
    JSON.stringify([...keys].sort());

/** Legacy is accepted only for the exact original three-field shape. */
export function normalizeEsimInput(input) {
  if (sameKeys(input, legacyKeys)) {
    return {
      category: "esim",
      description: "eSIM mobile data",
      constraints: {
        country: input.country,
        dataGB: input.dataGB,
        days: input.days,
      },
    };
  }
  return input;
}

/** A merchant must not sign a quote for requirements it cannot actually fulfill. */
export function validateEsimOffer({
  requirements,
  quote,
  sellerId,
  termsVersion,
}) {
  const r = normalizeEsimInput(requirements);
  if (!r || typeof r !== "object" || Array.isArray(r))
    return "Geçersiz ürün gereksinimleri";
  if (
    Object.keys(r).some(
      (key) =>
        ![
          "category",
          "description",
          "constraints",
          "maxDeliverySeconds",
        ].includes(key),
    )
  )
    return "Bilinmeyen ürün gereksinimi desteklenmiyor";
  if (r.category !== "esim") return "Bu satıcı yalnızca eSIM sunar";
  if (r.description !== "eSIM mobile data")
    return "Ürün açıklaması desteklenmiyor";
  const c = r.constraints;
  if (
    !c ||
    typeof c !== "object" ||
    Array.isArray(c) ||
    Object.keys(c).some((key) => !knownConstraints.has(key))
  )
    return "Bilinmeyen eSIM koşulu desteklenmiyor";
  if (!sameKeys(c, knownConstraints))
    return "Ülke, veri ve süre koşulları gereklidir";
  if (c.country !== "DE") return "Bu satıcı yalnızca Almanya paketi sunar";
  if (!Number.isSafeInteger(c.days) || c.days < 1 || c.days > 7)
    return "İstenen kullanım süresi karşılanamıyor";
  if (!Number.isSafeInteger(c.dataGB) || c.dataGB < 1 || c.dataGB > 5)
    return "İstenen veri miktarı karşılanamıyor";
  if (!["A", "B"].includes(sellerId)) return "Satıcı bilinmiyor";
  const eta = sellerId === "A" ? 3 : 8;
  if (
    r.maxDeliverySeconds !== undefined &&
    (!Number.isSafeInteger(r.maxDeliverySeconds) ||
      r.maxDeliverySeconds < 1 ||
      eta > r.maxDeliverySeconds)
  )
    return "İstenen teslim süresi karşılanamıyor";
  if (quote) {
    const historical = termsVersion === "legacy-esim-v1" && !quote.product;
    const p = historical
      ? {
          category: "esim",
          description: "eSIM mobile data",
          attributes: {
            country: quote.country,
            days: quote.days,
            dataGB: quote.dataGB,
          },
        }
      : quote.product;
    if (
      quote.sellerId !== sellerId ||
      quote.etaSeconds !== eta ||
      !p ||
      p.category !== "esim" ||
      p.description !== "eSIM mobile data" ||
      !sameKeys(p.attributes, knownConstraints) ||
      p.attributes.country !== "DE" ||
      p.attributes.days !== 7 ||
      p.attributes.dataGB !== 5
    )
      return "Teklif ürün bilgileri doğrulanamadı";
    if (
      (quote.country !== undefined && quote.country !== "DE") ||
      (quote.days !== undefined && quote.days !== 7) ||
      (quote.dataGB !== undefined && quote.dataGB !== 5)
    )
      return "Teklif ürün bilgileri doğrulanamadı";
  }
  return true;
}
