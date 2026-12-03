import { verifyTypedData } from 'viem';
import { hashLegacyEsimTerms, hashTerms, normalizeRequirements, quoteTypedData } from '@oldubitti/protocol';

const addr = /^0x[0-9a-fA-F]{40}$/;
const hash = /^0x[0-9a-fA-F]{64}$/;
const hex = /^0x[0-9a-fA-F]+$/;
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
const safe = (n) => Number.isSafeInteger(n) && n >= 0;

/** Authenticated merchant client; buyer session capabilities never cross this boundary. */
export function createSellerClient({ id, url, signer, payout, bearerToken, vaultAddress, timeoutMs = 5000, fetcher = fetch }) {
  if (!['A', 'B'].includes(id) || !addr.test(signer || '') || !addr.test(payout || '') || !addr.test(vaultAddress || '') || !bearerToken || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1) throw new Error('Invalid seller client configuration');
  const base = new URL(url);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash || (base.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname))) throw new Error('Seller URL must use HTTPS or local loopback');
  const scenario = (mode) => id === 'B' && mode !== 'lost-delivery' ? 'normal' : (mode || 'normal');
  async function post(path, body) {
    const response = await fetcher(new URL(path, base), {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${bearerToken}` },
      body: JSON.stringify({ vaultAddress, ...body }), redirect: 'error', signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) throw new Error(`Seller ${id} request failed (${response.status})`);
    return response.json();
  }
  const identifiers = ({ taskId, attemptId }) => {
    if (!hash.test(taskId || '') || typeof attemptId !== 'string' || !attemptId || attemptId.length > 200) throw new Error('Invalid attempt');
    return { taskId, attemptId };
  };
  return {
    id,
    async quote({ taskId, requirements, termsHash, termsVersion = "canonical-v2" }) {
      const normalized = normalizeRequirements(requirements);
      if (!hash.test(taskId || '') || !same(termsHash, termsVersion === "legacy-esim-v1" ? hashLegacyEsimTerms(normalized) : hashTerms(normalized))) throw new Error('Invalid quote request');
      const q = await post('/quote', { taskId, requirements: normalized, termsHash, termsVersion });
      if (q?.available === false && q.sellerId === id) return { sellerId:id, available:false, status:"rejected", reason:typeof q.reason === "string" ? q.reason.slice(0,200) : "Satıcı bu isteği karşılayamıyor." };
      if (!q || q.sellerId !== id || !same(q.taskId, taskId) || !same(q.termsHash, termsHash) || !same(q.seller, signer) || !same(q.payout, payout) || !safe(q.sellerNet) || q.sellerNet < 1 || !safe(q.platformFee) || !safe(q.sellerNet + q.platformFee) || !safe(q.etaSeconds) || !safe(q.expiry) || q.expiry <= Math.floor(Date.now() / 1000) || !hex.test(q.signature || '')) throw new Error('Invalid seller quote');
      if (!await verifyTypedData({ ...quoteTypedData(vaultAddress, q), address: signer, signature: q.signature })) throw new Error('Invalid seller signature');
      return q;
    },
    async reserve(input) {
      const result = await post('/reserve', { ...identifiers(input), quote: input.quote, scenario: scenario(input.scenario) });
      if (result.status === 'accepted' && typeof result.orderId === 'string' && result.orderId.length) return result;
      if (result.status === 'rejected') return { status: 'rejected' };
      throw new Error('Invalid seller reservation response');
    },
    async status(input) {
      const result = await post('/status', { ...identifiers(input), scenario: scenario(input.scenario) });
      if (result.status === 'accepted' && typeof result.orderId === 'string' && result.orderId.length) return result;
      if (['rejected', 'unknown', 'expired'].includes(result.status)) return { status: result.status };
      throw new Error('Invalid seller status response');
    },
    async deliver(input) {
      if (typeof input.orderId !== 'string' || !input.orderId || !hash.test(input.receipt?.txHash || '')) throw new Error('Invalid delivery request');
      const result = await post('/deliver', { ...identifiers(input), orderId: input.orderId, receipt: { txHash: input.receipt.txHash }, scenario: scenario(input.scenario) });
      if (typeof result.kind === 'string' && result.kind && typeof result.value === 'string' && result.value) {
        return {kind:result.kind,value:result.value,...(result.code === result.value ? {code:result.code} : {})};
      }
      if (typeof result.code !== 'string' || !result.code.length) throw new Error('Invalid delivery response');
      return { code: result.code };
    },
    async cancel(input) {
      if (!hash.test(input.receipt?.txHash || '')) throw new Error('Confirmed release proof required');
      const result = await post('/expire', { ...identifiers(input), receipt: { txHash: input.receipt.txHash } });
      if (result.status !== 'expired') throw new Error('Invalid expiry response');
      return { status: 'expired' };
    }
  };
}
