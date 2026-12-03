import { DatabaseSync } from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { normalizeRequirements, hashTerms, readStoredTerms } from '@oldubitti/protocol';

const hash = (value) => `0x${createHash('sha256').update(value).digest('hex')}`;
const key = (buyerId, requestId) => hash(JSON.stringify([buyerId, requestId]));
const clone = (value) => JSON.parse(JSON.stringify(value));
const integer = (value) => Number.isSafeInteger(value) && value >= 0;
const terminal = new Set(['delivered', 'rejected', 'expired']);

/** Local, single-host durable engine. Never share this SQLite file over a network filesystem. */
export function createEngine({ dbPath, sellers, vault, validateOffer, now = () => Date.now() }) {
  if (!dbPath || !Array.isArray(sellers) || !vault || typeof validateOffer !== 'function') throw new Error('dbPath, sellers, vault and validateOffer are required');
  const sellerMap = new Map(sellers.map((seller) => [seller.id, seller]));
  if (sellerMap.size !== sellers.length) throw new Error('duplicate seller id');
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS tasks (
      task_id TEXT PRIMARY KEY, buyer_id TEXT NOT NULL, request_id TEXT NOT NULL,
      input_json TEXT NOT NULL, state_json TEXT NOT NULL, owner TEXT, owner_pid INTEGER,
      UNIQUE(buyer_id, request_id)
    );`);
  const running = new Map();
  const stamp = () => new Date(now()).toISOString();
  const event = (state, type, detail = {}) => {
    const last = state.timeline.at(-1);
    if (type.endsWith('_unresolved') || type.endsWith('_pending')) {
      if (last?.type === type && last.sellerId === detail.sellerId) return;
    }
    state.timeline.push({ type, at: stamp(), ...detail });
  };
  const save = (state, owner) => {
    const result = db.prepare('UPDATE tasks SET state_json = ? WHERE task_id = ? AND owner = ?').run(JSON.stringify(state), state.taskId, owner);
    if (result.changes !== 1) throw new Error('task lock lost');
  };
  const rowFor = (buyerId, taskId) => db.prepare('SELECT * FROM tasks WHERE buyer_id = ? AND task_id = ?').get(buyerId, taskId);
  const result = (state) => ({ ...clone(state), elapsedMs: Math.max(0, (state.completedAtMs ?? now()) - state.createdAtMs) });
  const call = async (fn, arg) => {
    try { return await fn(arg) ?? { status: 'unknown' }; }
    catch { return { status: 'unknown' }; }
  };
  const statusRead = async (s, input, attempt) => {
    const seller = sellerMap.get(attempt.sellerId);
    if (!seller) return { status: 'unknown' };
    const result = await call(seller.status.bind(seller), { buyerId: input.buyerId, taskId: s.taskId, attemptId: attempt.attemptId, scenario: input.scenario });
    if (attempt.lastStatusLookup !== result.status) {
      attempt.lastStatusLookup = result.status;
      event(s, 'seller_status_checked', { sellerId: attempt.sellerId, status: result.status });
    }
    return result;
  };
  const qualified = (q, sellerId, s, input) => {
    if (q?.status === 'rejected' && typeof q.reason === 'string' && q.reason.length > 0 && q.reason.length <= 200 && !/[\x00-\x1f\x7f]/.test(q.reason)) return q.reason;
    if (!q || q.sellerId !== sellerId || q.taskId !== s.taskId || q.termsHash !== s.termsHash) return 'identity or terms mismatch';
    if ((!q.product || q.product.category !== input.requirements.category) && !(input.legacyProduct && !q.product)) return 'product category mismatch';
    if (!integer(q.sellerNet) || q.sellerNet === 0 || !integer(q.platformFee) || !Number.isSafeInteger(q.sellerNet + q.platformFee) || q.sellerNet + q.platformFee > input.cap) return 'budget exceeded or invalid amount';
    if (!integer(q.expiry) || q.expiry <= Math.floor(now() / 1000) || !integer(q.etaSeconds) || !q.signature || !q.seller || !q.payout) return 'expired or invalid quote';
    if (input.requirements.maxDeliverySeconds !== undefined && q.etaSeconds > input.requirements.maxDeliverySeconds) return 'delivery too slow';
    try {
      const verdict = validateOffer({ requirements: clone(input.requirements), quote: clone(q), sellerId, termsVersion:input.termsVersion });
      if (verdict === true) return null;
      if (typeof verdict === 'string' && verdict.length > 0 && verdict.length <= 200 && !/[\x00-\x1f\x7f]/.test(verdict)) return verdict;
    } catch {}
    return 'requirements not met';
  };
  async function run(s, input, owner) {
    const common = { buyerId: input.buyerId, taskId: s.taskId };
    const persist = () => save(s, owner);
    const notifyRelease = async () => {
      const notice = s.releaseNotification;
      if (!notice || notice.status !== 'pending') return;
      if (!notice.txHash && typeof vault.getRelease === 'function') {
        const found = await call(vault.getRelease.bind(vault), common);
        if (found.status === 'released' && found.txHash) { notice.txHash = found.txHash; persist(); }
      }
      const attempt = s.attempts.at(-1), seller = attempt && sellerMap.get(attempt.sellerId);
      if (!attempt || attempt.status === 'rejected') { notice.status = 'not_needed'; persist(); return; }
      if (!notice.txHash || !seller || typeof seller.cancel !== 'function') { event(s, 'release_notification_pending', { sellerId: attempt.sellerId }); persist(); return; }
      const notified = await call(seller.cancel.bind(seller), { ...common, attemptId: attempt.attemptId, orderId: attempt.orderId, receipt: { txHash: notice.txHash } });
      if (notified.status === 'expired' || notified.status === 'cancelled') { notice.status = 'confirmed'; event(s, 'seller_release_confirmed', { sellerId: attempt.sellerId }); }
      else event(s, 'release_notification_pending', { sellerId: attempt.sellerId });
      persist();
    };
    const markReleased = async (txHash) => {
      s.status = 'expired'; s.releaseNotification = { status: 'pending', ...(txHash ? { txHash } : {}) };
      event(s, 'budget_released', { txHash }); persist();
      await notifyRelease();
    };
    if (s.status === 'expired') { await notifyRelease(); return; }
    if (terminal.has(s.status)) return;
    let reserveDispatched = false;
    let settleDispatched = false;
    // At task expiry reconcile chain state first, including a possibly lost settlement.
    // A pending merchant can no longer be settled after the vault deadline.
    if (input.expiry <= Math.floor(now() / 1000) && s.status !== 'paid') {
      if (s.status === 'created') { s.status = 'expired'; event(s, 'task_expired'); persist(); return; }
      const chain = await call(vault.getTask.bind(vault), common);
      if (chain.status === 'settled') { s.status = 'settling'; if (chain.txHash) s.txHash = chain.txHash; persist(); }
      else if (chain.status === 'released') { await markReleased(chain.txHash); return; }
      else if (chain.status === 'absent') { s.status = 'expired'; event(s, 'task_expired'); persist(); return; }
      else if (chain.status === 'reserved' && typeof vault.release === 'function') {
        const released = await call(vault.release.bind(vault), common);
        if (released.status === 'released') {
          await markReleased(released.txHash); return;
        }
        event(s, 'budget_release_unresolved'); persist(); return;
      } else { event(s, 'expiry_reconciliation_pending'); persist(); return; }
    }
    if (s.status === 'created') {
      s.status = 'reserving_budget'; event(s, 'budget_reservation_started', { amount: input.cap }); persist();
      reserveDispatched = true;
      const r = await call(vault.reserve.bind(vault), { ...common, termsHash: s.termsHash, cap: input.cap, expiry: input.expiry });
      if (r.status === 'reserved') { s.status = 'budget_reserved'; event(s, 'budget_reserved', { receipt: r.receipt, txHash: r.txHash }); persist(); }
      else if (r.status === 'rejected') { s.status = 'rejected'; event(s, 'budget_rejected'); persist(); return; }
    }
    if (s.status === 'reserving_budget') {
      let r = await call(vault.getTask.bind(vault), common);
      if (r.status === 'absent' && !reserveDispatched && input.expiry > Math.floor(now() / 1000)) {
        event(s, 'budget_reservation_retried'); persist();
        r = await call(vault.reserve.bind(vault), { ...common, termsHash: s.termsHash, cap: input.cap, expiry: input.expiry });
        if (r.status === 'rejected') { s.status = 'rejected'; event(s, 'budget_rejected'); persist(); return; }
      }
      if (r.status === 'reserved') { s.status = 'budget_reserved'; event(s, 'budget_reserved', { receipt: r.receipt, txHash: r.txHash }); persist(); }
      else { event(s, 'budget_reservation_unresolved'); persist(); return; }
    }
    if (s.status === 'budget_reserved') {
      if (input.expiry <= Math.floor(now()/1000)) { event(s, 'expiry_reconciliation_pending'); persist(); return; }
      const quotes = await Promise.all(sellers.map(async (seller) => {
        const requestedAt = stamp();
        const q = await call(seller.quote.bind(seller), { ...common, requirements: input.requirements, termsVersion: input.termsVersion, termsHash: s.termsHash, cap: input.cap, expiry: input.expiry, scenario: input.scenario });
        return { sellerId: seller.id, requestedAt, receivedAt: stamp(), quote: q, rejection: qualified(q, seller.id, s, input) };
      }));
      s.quotes = quotes; event(s, 'quotes_received', { quotes: quotes.map(({sellerId, rejection}) => ({sellerId, rejection})) });
      s.eligible = quotes.filter((q) => !q.rejection).sort((a,b) => a.quote.etaSeconds - b.quote.etaSeconds || (a.quote.sellerNet + a.quote.platformFee) - (b.quote.sellerNet + b.quote.platformFee) || a.sellerId.localeCompare(b.sellerId)).map((q) => q.sellerId);
      s.status = 'selecting'; persist();
    }
    while (s.status === 'selecting' || s.status === 'seller_pending') {
      let a = s.attempts.at(-1);
      let response;
      if (s.status === 'selecting') {
        const id = s.eligible.find((id) => !s.attempts.some((old) => old.sellerId === id));
        if (!id) { s.status = 'awaiting_expiry'; event(s, 'no_eligible_seller'); persist(); return; }
        const quote = s.quotes.find((q) => q.sellerId === id).quote;
        if (qualified(quote, id, s, input)) { s.attempts.push({sellerId: id, status: 'rejected', reason: 'quote expired or invalid'}); persist(); continue; }
        a = { sellerId: id, attemptId: hash(JSON.stringify([s.taskId, id])), status: 'pending', quote };
        s.attempts.push(a); s.status = 'seller_pending'; event(s, 'seller_reservation_started', { sellerId: id, attemptId: a.attemptId }); persist();
        response = await call(sellerMap.get(id).reserve.bind(sellerMap.get(id)), { ...common, attemptId: a.attemptId, quote, scenario: input.scenario });
      } else response = await statusRead(s, input, a);
      if (response.status === 'unknown' || !response.status) response = await statusRead(s, input, a);
      if (response.status === 'accepted' && response.orderId) {
        a.status = 'accepted'; a.orderId = response.orderId; s.status = 'seller_reserved'; event(s, 'seller_reserved', { sellerId: a.sellerId, orderId: a.orderId }); persist();
      } else if (response.status === 'rejected' || response.status === 'cancelled' || response.status === 'expired') {
        a.status = response.status; s.status = 'selecting'; event(s, 'seller_rejected', { sellerId: a.sellerId, reason: response.status }); persist();
      } else { event(s, 'seller_status_unresolved', { sellerId: a.sellerId }); persist(); return; }
    }
    if (s.status === 'seller_reserved') {
      const a = s.attempts.at(-1);
      if (qualified(a.quote, a.sellerId, s, input) || input.expiry <= Math.floor(now()/1000)) {
        // Without a confirmed cancellation the hold remains unresolved; do not buy elsewhere.
        s.status = 'reservation_expired'; event(s, 'reservation_expired', { sellerId: a.sellerId }); persist(); return;
      }
      s.status = 'settling'; event(s, 'settlement_started', { sellerId: a.sellerId }); persist();
      settleDispatched = true;
      const r = await call(vault.settle.bind(vault), { ...common, quote: a.quote });
      if (r.txHash) { s.txHash = r.txHash; persist(); }
      if (r.status === 'settled' && r.receipt) { s.receipt = r.receipt; s.status = 'paid'; event(s, 'payment_confirmed', { txHash: r.txHash }); persist(); }
      else if (r.status === 'rejected') { s.status = 'payment_failed'; event(s, 'payment_rejected'); persist(); return; }
    }
    if (s.status === 'settling') {
      let r = await call(vault.getSettlement.bind(vault), { ...common, txHash: s.txHash });
      const a = s.attempts.at(-1);
      if (r.status === 'absent' && !settleDispatched && a && !qualified(a.quote, a.sellerId, s, input) && input.expiry > Math.floor(now() / 1000)) {
        event(s, 'settlement_retried', { sellerId: a.sellerId }); persist();
        r = await call(vault.settle.bind(vault), { ...common, quote: a.quote });
      }
      if (r.txHash) s.txHash = r.txHash;
      if (r.status === 'settled' && r.receipt) { s.receipt = r.receipt; s.status = 'paid'; event(s, 'payment_confirmed', { txHash: r.txHash }); persist(); }
      else if (r.status === 'failed' || r.status === 'rejected') { s.status = 'payment_failed'; event(s, 'payment_failed'); persist(); return; }
      else { event(s, 'payment_unresolved'); persist(); return; }
    }
    if (s.status === 'paid') {
      const a = s.attempts.at(-1), seller = sellerMap.get(a.sellerId);
      if (!seller) return;
      const d = await call(seller.deliver.bind(seller), { ...common, attemptId: a.attemptId, orderId: a.orderId, receipt: s.receipt, scenario: input.scenario });
      if ((typeof d.kind === 'string' && d.kind.length && typeof d.value === 'string' && d.value.length) || (typeof d.code === 'string' && d.code.length)) { s.delivery = d; s.status = 'delivered'; s.completedAtMs = now(); event(s, 'delivered', { sellerId: a.sellerId }); }
      else event(s, 'delivery_pending', { sellerId: a.sellerId });
      persist();
    }
  }
  async function resume({ buyerId, taskId }) {
    if (!buyerId || !taskId) throw new Error('buyerId and taskId required');
    const runningKey = JSON.stringify([buyerId, taskId]);
    if (running.has(runningKey)) return running.get(runningKey);
    const work = (async () => {
      let row = rowFor(buyerId, taskId);
      if (!row) throw new Error('task not found');
      if (row.owner) {
        let alive = true;
        try { process.kill(row.owner_pid, 0); } catch (err) { if (err.code === 'ESRCH') alive = false; }
        if (!alive) db.prepare('UPDATE tasks SET owner = NULL, owner_pid = NULL WHERE task_id = ? AND owner = ?').run(taskId, row.owner);
      }
      const owner = randomUUID();
      const got = db.prepare('UPDATE tasks SET owner = ?, owner_pid = ? WHERE task_id = ? AND buyer_id = ? AND owner IS NULL').run(owner, process.pid, taskId, buyerId);
      if (!got.changes) return result(JSON.parse(rowFor(buyerId, taskId).state_json));
      try {
        row = rowFor(buyerId, taskId);
        const state = JSON.parse(row.state_json);
        const storedInput = JSON.parse(row.input_json);
        const {digest,...terms} = readStoredTerms(storedInput.requirements,storedInput.termsVersion);
        if (digest !== state.termsHash) throw new Error('stored task terms hash mismatch');
        Object.assign(storedInput,terms);
        await run(state, storedInput, owner);
        return result(state);
      } finally { db.prepare('UPDATE tasks SET owner = NULL, owner_pid = NULL WHERE task_id = ? AND owner = ?').run(taskId, owner); }
    })();
    running.set(runningKey, work);
    try { return await work; } finally { running.delete(runningKey); }
  }
  async function fulfill({ buyerId, requestId, requirements, cap, expiry, scenario = null }) {
    if (typeof buyerId !== 'string' || !buyerId || typeof requestId !== 'string' || !requestId || !integer(cap) || !cap || !integer(expiry)) throw new Error('invalid purchase input');
    const normalized = normalizeRequirements(requirements);
    const input = { buyerId, requestId, requirements: normalized, cap, expiry, scenario, termsVersion: 'canonical-v2' };
    const taskId = key(buyerId, requestId), termsHash = hashTerms(normalized);
    const state = { taskId, termsHash, status: 'created', createdAtMs: now(), quotes: [], attempts: [], timeline: [] };
    event(state, 'task_created');
    db.prepare('INSERT OR IGNORE INTO tasks(task_id,buyer_id,request_id,input_json,state_json) VALUES(?,?,?,?,?)').run(taskId, buyerId, requestId, JSON.stringify(input), JSON.stringify(state));
    const row = rowFor(buyerId, taskId);
    const existing = row && JSON.parse(row.input_json);
    if (existing) { existing.requirements = normalizeRequirements(existing.requirements); existing.termsVersion = input.termsVersion; }
    if (!existing || JSON.stringify({...existing, expiry: 0}) !== JSON.stringify({...input, expiry: 0})) throw new Error('requestId already used with different input');
    return resume({ buyerId, taskId });
  }
  function getOrder({ buyerId, taskId }) {
    const row = rowFor(buyerId, taskId);
    if (!row) throw new Error('task not found');
    return result(JSON.parse(row.state_json));
  }
  function getTask({ buyerId, requestId }) { return getOrder({ buyerId, taskId: key(buyerId, requestId) }); }
  async function reconcilePending(buyerId) {
    const pending = db.prepare(`SELECT task_id FROM tasks WHERE buyer_id = ?
      AND (json_extract(state_json, '$.status') NOT IN ('delivered', 'rejected', 'expired')
        OR json_extract(state_json, '$.releaseNotification.status') = 'pending')`).all(buyerId);
    for (const task of pending) await resume({buyerId, taskId:task.task_id});
  }
  return { fulfill, resume, getOrder, getTask, reconcilePending, close: () => db.close() };
}
