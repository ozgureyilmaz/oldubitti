// Oldubitti personal-agent connector v1. Requires native fetch (Node 22+).
// Public preview only. For the response shapes see /agents/openapi.json.
const origin = "https://oldubitti.solodot.io";

async function request(path, options = {}) {
  const response = await fetch(origin + path, {
    ...options,
    credentials: "omit",
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
    headers: { accept: "application/json", ...options.headers }
  });
  if (!response.ok) throw new Error("Oldubitti returned HTTP " + response.status);
  return response.json();
}

export function getQuotes(requirements) {
  return request("/api/quotes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ requirements })
  });
}

export async function getStatus() {
  const { network, chain, stores, ready, canPurchase } = await request("/api/session");
  return { network, chain, stores, ready, canPurchase };
}
