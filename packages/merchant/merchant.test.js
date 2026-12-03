import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMerchantServer } from './index.js';
import { hashTerms } from '@oldubitti/protocol';

const privateKey = `0x${'01'.padStart(64, '0')}`;
const payout = `0x${'12'.repeat(20)}`;
const vaultAddress = `0x${'34'.repeat(20)}`;
const requirements = { country: 'DE', days: 7, dataGB: 5 };
const token = 'merchant-test-token';
const receipt = { txHash: `0x${'56'.repeat(32)}` };

async function fixture(t, sellerId = 'A') {
  const dir = await mkdtemp(join(tmpdir(), 'oldubitti-merchant-'));
  const config = { sellerId, network: 'local-anvil', privateKey, payout, dbPath: join(dir, 'orders.sqlite'), bearerToken: token, verifySettlement: async ({ txHash }) => txHash === receipt.txHash, verifyRelease: async ({ txHash }) => txHash === `0x${'99'.repeat(32)}` };
  let server, base;
  async function start() {
    server = createMerchantServer(config);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  }
  async function stop() { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
  await start();
  t.after(async () => { if (server.listening) await stop(); await rm(dir, { recursive: true, force: true }); });
  async function post(path, body, auth = token) {
    const res = await fetch(base + path, { method: 'POST', headers: { authorization: `Bearer ${auth}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  }
  async function quote(taskId = `0x${'11'.repeat(32)}`) {
    const result = await post('/quote', { vaultAddress, taskId, requirements, termsHash: hashTerms(requirements) });
    assert.equal(result.status, 200); return result.body;
  }
  return { post, quote, restart: async () => { await stop(); await start(); }, dashboard: async () => (await fetch(base)).text() };
}
const attempt = (q, scenario = 'normal') => ({ vaultAddress, taskId: q.taskId, attemptId: 'attempt-1', quote: q, scenario });

test('reject is durable and creates no allocation; another seller can accept', async t => {
  const a = await fixture(t); const b = await fixture(t, 'B'); const qa = await a.quote();
  const request = attempt(qa, 'reject');
  assert.deepEqual((await a.post('/reserve', request)).body, { status: 'rejected' });
  await a.restart();
  assert.deepEqual((await a.post('/reserve', { ...request, scenario: 'normal' })).body, { status: 'rejected' });
  assert.match(await a.dashboard(), /data-stat="accepted">0</);
  const qb = await b.quote(); assert.equal(qb.sellerNet, 8_000_000);
  assert.equal((await b.post('/reserve', attempt(qb))).body.status, 'accepted');
});

test('lost acceptance recovers original order; repeated attempt cannot allocate another order', async t => {
  const a = await fixture(t); const q = await a.quote(); const req = attempt(q, 'lost-accept');
  assert.equal((await a.post('/reserve', req)).status, 503);
  await a.restart();
  const status = (await a.post('/status', req)).body;
  assert.equal(status.status, 'accepted');
  assert.deepEqual((await a.post('/reserve', req)).body, status);
  assert.equal((await a.post('/reserve', { ...req, attemptId: 'attempt-2', scenario: 'normal' })).status, 409);
  assert.match(await a.dashboard(), /data-stat="accepted">1</);
});

test('unresolved stays unknown on status; no duplicate accepted allocation', async t => {
  const a = await fixture(t); const q = await a.quote(); const req = attempt(q, 'unresolved');
  assert.equal((await a.post('/reserve', req)).status, 503);
  await a.restart();
  assert.deepEqual((await a.post('/status', { ...req, scenario: 'normal' })).body, { status: 'unknown' });
  assert.equal((await a.post('/reserve', { ...req, attemptId: 'another' })).status, 409);
});

test('delivery requires verified settlement and returns original code after lost response and restart', async t => {
  const a = await fixture(t); const q = await a.quote(); const req = attempt(q, 'lost-delivery');
  const { orderId } = (await a.post('/reserve', req)).body;
  const delivery = { ...req, orderId, receipt };
  assert.equal((await a.post('/deliver', { ...delivery, receipt: { txHash: `0x${'ab'.repeat(32)}` } })).status, 403);
  assert.equal((await a.post('/deliver', delivery)).status, 503);
  await a.restart();
  const result = await a.post('/deliver', delivery);
  assert.match(result.body.code, /^DEMO-A-/);
  assert.deepEqual((await a.post('/deliver', delivery)).body, result.body);
  assert.doesNotMatch(await a.dashboard(), /DEMO-A-/);
});

test('merchant API rejects anonymous and tampered quotes', async t => {
  const a = await fixture(t); const q = await a.quote();
  assert.equal((await a.post('/status', attempt(q), 'bad')).status, 401);
  assert.equal((await a.post('/reserve', { ...attempt(q), quote: { ...q, sellerNet: 1 } })).status, 400);
  assert.equal((await a.post('/reserve', { ...attempt(q), quote: { ...q, termsHash: `0x${'aa'.repeat(32)}` } })).status, 400);
});

test('concurrent retries return the same order', async t => {
  const a = await fixture(t); const q = await a.quote(); const req = attempt(q);
  const results = await Promise.all(Array.from({ length: 8 }, () => a.post('/reserve', req)));
  assert.ok(results.every(result => result.status === 200));
  assert.ok(results.every(result => result.body.orderId === results[0].body.orderId));
  assert.match(await a.dashboard(), /data-stat="accepted">1</);
});


test('hold expires only after confirmed release and never after settlement', async t => {
  const a = await fixture(t); const q = await a.quote(); const req = attempt(q);
  const { orderId } = (await a.post('/reserve', req)).body;
  assert.equal((await a.post('/expire', { ...req, receipt })).status, 403);
  assert.equal((await a.post('/status', req)).body.status, 'accepted');
  const released = { txHash: `0x${'99'.repeat(32)}` };
  assert.deepEqual((await a.post('/expire', { ...req, receipt: released })).body, { status: 'expired' });
  await a.restart();
  assert.deepEqual((await a.post('/status', req)).body, { status: 'expired' });
  assert.equal((await a.post('/deliver', { ...req, orderId, receipt })).status, 404);
  const q2 = await a.quote(`0x${'22'.repeat(32)}`); const req2 = attempt(q2);
  const order2 = (await a.post('/reserve', req2)).body.orderId;
  assert.equal((await a.post('/deliver', { ...req2, orderId: order2, receipt })).status, 200);
  assert.equal((await a.post('/expire', { ...req2, receipt: released })).status, 409);
  assert.equal((await a.post('/deliver', { ...req2, orderId: order2, receipt })).status, 200);
});


test('dashboard reports only observed payment and delivery totals without private identifiers', async t => {
  const a = await fixture(t);
  const q1 = await a.quote(); const req1 = attempt(q1, 'lost-delivery');
  const q2 = await a.quote(`0x${'22'.repeat(32)}`); const req2 = attempt(q2, 'reject');
  const { orderId } = (await a.post('/reserve', req1)).body;
  await a.post('/reserve', req2);
  let page = await a.dashboard();
  assert.match(page, /Yerel Anvil · Fuji provası/);
  assert.match(page, /data-stat="quotes">2</);
  assert.match(page, /data-stat="accepted">1</);
  assert.match(page, /data-stat="rejected">1</);
  assert.match(page, /data-stat="unverified">1</);
  assert.match(page, /data-stat="paidPending">0</);
  assert.match(page, /data-stat="verifiedNet">0,00/);
  assert.doesNotMatch(page, new RegExp(`${orderId}|${q1.taskId}|${token}`));
  const delivery = { ...req1, orderId, receipt };
  assert.equal((await a.post('/deliver', delivery)).status, 503);
  page = await a.dashboard();
  assert.match(page, /data-stat="unverified">0</);
  assert.match(page, /data-stat="paidPending">1</);
  assert.match(page, /data-stat="verifiedNet">9,00/);
  assert.match(page, /data-stat="deliveredNet">0,00/);
  assert.doesNotMatch(page, /DEMO-A-/);
  const code = (await a.post('/deliver', delivery)).body.code;
  page = await a.dashboard();
  assert.match(page, /data-stat="delivered">1</);
  assert.match(page, /data-stat="paidPending">0</);
  assert.match(page, /data-stat="verifiedNet">9,00/);
  assert.match(page, /data-stat="deliveredNet">9,00/);
  assert.doesNotMatch(page, new RegExp(`${code}|${orderId}|${q1.taskId}|${token}|${receipt.txHash}`));
  await a.restart();
  assert.match(await a.dashboard(), /data-stat="deliveredNet">9,00/);
});

test('stores retain distinct product offer and only report their own records', async t => {
  const a = await fixture(t), b = await fixture(t, 'B');
  await a.quote();
  const pageA = await a.dashboard(), pageB = await b.dashboard();
  assert.match(pageA, /<title>Hızlı Hat · Almanya eSIM<\/title>/);
  assert.match(pageB, /<title>Ekonomik Hat · Almanya eSIM<\/title>/);
  assert.match(pageA, /class="brand"[^>]+>.*Hızlı Hat<\/a>/);
  assert.match(pageB, /class="brand"[^>]+>.*Ekonomik Hat<\/a>/);
  assert.match(pageA, /9,50/); assert.match(pageA, /3 saniye/);
  assert.match(pageB, /8,50/); assert.match(pageB, /8 saniye/);
  assert.match(pageA, /data-stat="quotes">1</); assert.match(pageB, /data-stat="quotes">0</);
});
