import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { privateKeyToAccount } from 'viem/accounts';
import { verifyTypedData } from 'viem';
import { hashTerms, normalizeRequirements, quoteTypedData } from '@oldubitti/protocol';

const product = { country: 'DE', days: 7, dataGB: 5 };
const scenarios = new Set(['normal', 'reject', 'lost-accept', 'unresolved', 'lost-delivery']);
const hex32 = /^0x[0-9a-fA-F]{64}$/;
const address = /^0x[0-9a-fA-F]{40}$/;
const asKey = (s) => String(s).toLowerCase();
const fail = (status, message) => Object.assign(new Error(message), { status });

/** Each instance has its own private database and signing identity. */
export function createMerchantServer(config) {
  const { sellerId, privateKey, payout, dbPath, bearerToken, verifySettlement, verifyRelease = async () => false } = config;
  if (!['A', 'B'].includes(sellerId) || !address.test(payout || '') || !bearerToken || typeof verifySettlement !== 'function') throw new Error('Invalid merchant configuration');
  const account = privateKeyToAccount(privateKey);
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS quotes (id INTEGER PRIMARY KEY, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts (
      vault TEXT NOT NULL, task TEXT NOT NULL, attempt TEXT NOT NULL, scenario TEXT NOT NULL,
      state TEXT NOT NULL, order_id TEXT UNIQUE, code TEXT, quote TEXT NOT NULL,
      reserve_lost INTEGER NOT NULL DEFAULT 0, delivery_lost INTEGER NOT NULL DEFAULT 0,
      delivered INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(vault, task, attempt));
    CREATE UNIQUE INDEX IF NOT EXISTS one_accepted_per_task ON attempts(vault,task) WHERE state='accepted';`);
  const getAttempt = db.prepare('SELECT * FROM attempts WHERE vault=? AND task=? AND attempt=?');
  const counts = db.prepare("SELECT COUNT(*) AS attempts, COALESCE(SUM(state IN ('accepted','expired')),0) AS accepted, COALESCE(SUM(delivered),0) AS delivered, COALESCE(SUM(CASE WHEN delivered=1 THEN json_extract(quote, '$.sellerNet') ELSE 0 END),0) AS net FROM attempts");
  const equalSecret = (provided) => {
    const a = Buffer.from(provided || ''); const b = Buffer.from(`Bearer ${bearerToken}`);
    return a.length === b.length && timingSafeEqual(a, b);
  };
  const keys = (body) => {
    if (!address.test(body.vaultAddress || '') || !hex32.test(body.taskId || '') || typeof body.attemptId !== 'string' || body.attemptId.length < 1 || body.attemptId.length > 200) throw fail(400, 'Invalid task identifiers');
    return [asKey(body.vaultAddress), asKey(body.taskId), body.attemptId];
  };
  const requireQuote = async (body) => {
    const q = body.quote;
    if (!q || asKey(q.taskId) !== asKey(body.taskId) || q.sellerId !== sellerId || asKey(q.seller) !== asKey(account.address) || asKey(q.payout) !== asKey(payout) || q.sellerNet !== (sellerId === 'A' ? 9_000_000 : 8_000_000) || q.platformFee !== 500_000 || q.country !== 'DE' || q.days !== 7 || q.dataGB !== 5 || !Number.isSafeInteger(q.expiry) || !hex32.test(q.termsHash || '')) throw fail(400, 'Quote does not match this seller and product');
    if (!await verifyTypedData({ ...quoteTypedData(body.vaultAddress, q), address: account.address, signature: q.signature })) throw fail(400, 'Invalid quote signature');
  };
  async function handle(path, body) {
    if (path === '/quote') {
      if (!address.test(body.vaultAddress || '') || !hex32.test(body.taskId || '') || !body.requirements) throw fail(400, 'Invalid quote request');
      const req = normalizeRequirements(body.requirements);
      if (req.country !== 'DE' || req.days > 7 || req.dataGB > 5 || body.termsHash !== hashTerms(req)) throw fail(400, 'Unsupported requirements');
      const q = { taskId: body.taskId, termsHash: body.termsHash, sellerId, seller: account.address, payout, sellerNet: sellerId === 'A' ? 9_000_000 : 8_000_000, platformFee: 500_000, expiry: Math.floor(Date.now() / 1000) + 300, ...product, etaSeconds: sellerId === 'A' ? 3 : 8 };
      q.signature = await account.signTypedData(quoteTypedData(body.vaultAddress, q));
      db.prepare('INSERT INTO quotes(created_at) VALUES(?)').run(Date.now());
      return q;
    }
    if (!['/reserve', '/status', '/deliver', '/expire'].includes(path)) throw fail(404, 'Not found');
    const k = keys(body);
    let row = getAttempt.get(...k);
    if (path === '/reserve') {
      await requireQuote(body);
      row = getAttempt.get(...k);
      if (row) {
        if (JSON.stringify(body.quote) !== row.quote) throw fail(409, 'Attempt quote changed');
        return row.state === 'accepted' ? { status: 'accepted', orderId: row.order_id } : { status: row.state };
      }
      if (db.prepare("SELECT 1 FROM attempts WHERE vault=? AND task=? AND state='expired'").get(k[0], k[1])) throw fail(409, 'Task was released');
      if (!scenarios.has(body.scenario || 'normal')) throw fail(400, 'Invalid scenario');
      if (body.quote.expiry <= Math.floor(Date.now() / 1000)) throw fail(400, 'Quote expired');
      const mode = body.scenario || 'normal';
      const state = mode === 'reject' ? 'rejected' : 'accepted';
      const orderId = state === 'accepted' ? `${sellerId}-${randomBytes(16).toString('hex')}` : null;
      const code = state === 'accepted' ? `DEMO-${sellerId}-${randomBytes(16).toString('hex')}` : null;
      try {
        db.prepare('INSERT INTO attempts(vault,task,attempt,scenario,state,order_id,code,quote,reserve_lost) VALUES(?,?,?,?,?,?,?,?,?)').run(...k, mode, state, orderId, code, JSON.stringify(body.quote), mode === 'lost-accept' || mode === 'unresolved' ? 1 : 0);
      } catch (err) {
        if (String(err.message).includes('UNIQUE')) {
          const previous = getAttempt.get(...k);
          if (previous && JSON.stringify(body.quote) === previous.quote) return previous.state === 'accepted' ? { status: 'accepted', orderId: previous.order_id } : { status: 'rejected' };
          throw fail(409, 'An order already exists for this task');
        }
        throw err;
      }
      if (mode === 'lost-accept' || mode === 'unresolved') throw fail(503, 'Reservation response unavailable');
      return state === 'accepted' ? { status: 'accepted', orderId } : { status: 'rejected' };
    }
    if (path === '/status') {
      if (!row) return { status: 'unknown' };
      if (row.scenario === 'unresolved' && row.state === 'accepted') return { status: 'unknown' };
      return row.state === 'accepted' ? { status: 'accepted', orderId: row.order_id } : { status: row.state };
    }
    if (path === '/expire') {
      if (!row || row.state !== 'accepted') throw fail(404, 'Active order not found');
      if (!hex32.test(body.receipt?.txHash || '')) throw fail(400, 'Release transaction hash required');
      if (await verifyRelease({ vaultAddress: body.vaultAddress, taskId: body.taskId, txHash: body.receipt.txHash }) !== true) throw fail(403, 'Task release not confirmed');
      db.prepare("UPDATE attempts SET state='expired' WHERE vault=? AND task=? AND attempt=? AND state='accepted' AND delivered=0").run(...k);
      row = getAttempt.get(...k);
      if (row.state !== 'expired') throw fail(409, 'Order is already delivered');
      return { status: 'expired' };
    }
    if (!row || row.state !== 'accepted' || body.orderId !== row.order_id) throw fail(404, 'Order not found');
    if (!hex32.test(body.receipt?.txHash || '')) throw fail(400, 'Transaction hash required');
    const valid = await verifySettlement({ vaultAddress: body.vaultAddress, taskId: body.taskId, quote: JSON.parse(row.quote), txHash: body.receipt.txHash });
    if (valid !== true) throw fail(403, 'Settlement not confirmed for this order');
    row = getAttempt.get(...k);
    if (!row || row.state !== 'accepted') throw fail(409, 'Order is not active');
    if (row.scenario === 'lost-delivery' && !row.delivery_lost) {
      db.prepare('UPDATE attempts SET delivery_lost=1 WHERE vault=? AND task=? AND attempt=?').run(...k);
      throw fail(503, 'Delivery response unavailable');
    }
    db.prepare('UPDATE attempts SET delivered=1 WHERE vault=? AND task=? AND attempt=?').run(...k);
    return { code: row.code };
  }
  const server = createServer(async (request, response) => {
    const send = (status, payload) => { response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); response.end(JSON.stringify(payload)); };
    if (request.method === 'GET' && request.url === '/') {
      const stats = counts.get(); const quoteCount = db.prepare('SELECT COUNT(*) AS n FROM quotes').get().n;
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      const name = sellerId === 'A' ? 'Hızlı Hat' : 'Ekonomik Hat';
      const color = sellerId === 'A' ? '#5331cf' : '#08745e';
      response.end(`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name} · Test Mağazası</title><style>body{margin:0;background:#f3f4f8;color:#20202a;font:16px system-ui}main{max-width:760px;margin:auto;padding:clamp(20px,5vw,56px)}header{background:${color};color:white;border-radius:20px;padding:28px}h1{margin:6px 0}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px;margin:20px 0}.card{background:white;border-radius:14px;padding:20px}.number{font-size:1.8rem;font-weight:700;margin:8px 0}.small{color:#555;line-height:1.5}</style><main><header><small>OLDUBİTTİ · SATICI ${sellerId}</small><h1>${name}</h1><p>Almanya · 7 gün · 5 GB · ${sellerId === 'A' ? '9,50' : '8,50'} test USDC</p></header><section><div class="card">Teklifler<div class="number">${quoteCount}</div></div><div class="card">Kabul edilen<div class="number">${stats.accepted}</div></div><div class="card">Teslim edilen<div class="number">${stats.delivered}</div></div><div class="card">Doğrulanmış satıcı geliri<div class="number">${(stats.net / 1_000_000).toFixed(2)} USDC</div></div></section><p class="small">Bu ürünler ve teslim kodları simülasyondur; mobil servis sağlamaz. Gelir yalnızca ödemesi doğrulanmış ve teslim edilmiş siparişleri içerir.</p></main></html>`); return;
    }
    if (request.method !== 'POST') return send(404, { error: 'Not found' });
    if (!equalSecret(request.headers.authorization)) return send(401, { error: 'Unauthorized' });
    try {
      let input = '';
      for await (const part of request) { input += part; if (input.length > 32768) throw fail(413, 'Request too large'); }
      const body = JSON.parse(input);
      send(200, await handle(request.url, body));
    } catch (error) { send(error.status || (error instanceof SyntaxError ? 400 : 500), { error: error.status ? error.message : 'Request failed' }); }
  });
  server.on('close', () => db.close());
  return server;
}
