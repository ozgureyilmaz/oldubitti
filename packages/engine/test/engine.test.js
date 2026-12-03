import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createEngine } from '../src/index.js';

function fixture(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'oldubitti-engine-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dbPath = join(dir, 'tasks.db');
  const counters = { reserveBudget: 0, reserveA: 0, reserveB: 0, settle: 0, deliver: 0 };
  const orders = new Map();
  const account = { balance: 20_000_000, reserved: 0, seller: 0, platform: 0 };
  let chainStatus = 'absent', receipt;
  const vault = {
    async reserve({ cap }) { counters.reserveBudget++; if (options.reserveBudgetUnknown) throw Error('not dispatched'); if (account.balance - account.reserved < cap) return { status: 'rejected' }; account.reserved += cap; chainStatus = 'reserved'; return { status: 'reserved' }; },
    async getTask() { return { status: chainStatus }; },
    async settle({ quote }) { counters.settle++; if (options.settlementNotDispatched) throw Error('not dispatched'); if (chainStatus !== 'reserved') return { status: 'rejected' }; account.balance -= quote.sellerNet + quote.platformFee; account.reserved = 0; account.seller += quote.sellerNet; account.platform += quote.platformFee; chainStatus = 'settled'; receipt = { txHash: '0xtest', sellerId: quote.sellerId }; if (options.lostPayment) throw Error('lost receipt'); return { status: 'settled', txHash: '0xtest', receipt }; },
    async release() { account.reserved = 0; chainStatus = 'released'; return {status: 'released'}; },
    async getSettlement() { if (options.settlementAbsent && chainStatus === 'reserved') return {status:'absent'}; if (options.paymentUnknown) return { status: 'unknown' }; return chainStatus === 'settled' ? { status: 'settled', txHash: '0xtest', receipt } : { status: 'unknown' }; }
  };
  const sellers = ['A','B'].map((id) => ({
    id,
    async quote({taskId, termsHash, requirements, expiry}) { return { taskId, termsHash, sellerId:id, seller:id, payout:id, sellerNet:id === 'A' ? 9_000_000 : 8_000_000, platformFee:500_000, expiry, signature:'signed', product:{category:requirements.category,description:requirements.description,attributes:requirements.constraints}, etaSeconds:id === 'A' ? 3 : 8 }; },
    async reserve({taskId, attemptId}) {
      counters[`reserve${id}`]++;
      if (id === 'A' && options.rejectA) return { status:'rejected' };
      const order = { status:'accepted', orderId:`${id}-${taskId}` }; orders.set(attemptId, order);
      if (id === 'A' && (options.lostA || options.unknownA)) throw Error('lost reserve reply');
      return order;
    },
    async status({attemptId}) { if (id === 'A' && options.unknownA) return {status:'unknown'}; return orders.get(attemptId) ?? {status:'unknown'}; },
    async deliver() { counters.deliver++; if (options.loseDelivery) { options.loseDelivery = false; throw Error('lost delivery'); } return {code:`${id}-code`}; }
  }));
  const clock = { now: Date.now() };
  const open = () => createEngine({dbPath,sellers,vault,validateOffer:options.validateOffer ?? (()=>true),now: () => clock.now});
  const input = { buyerId:'buyer-1', requestId:'request-1', requirements:{country:'DE',days:7,dataGB:5}, cap:10_000_000, expiry:Math.floor(Date.now()/1000)+3600 };
  return {open,input,counters,account,options,clock,dbPath,vault,sellers};
}

test('successful purchase pays A once and releases unused budget', async t => {
  const f = fixture(t), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input), b = await engine.fulfill(f.input);
  assert.equal(a.status,'delivered'); assert.equal(a.delivery.code,'A-code'); assert.equal(b.taskId,a.taskId);
  assert.deepEqual(f.account,{balance:10_500_000,reserved:0,seller:9_000_000,platform:500_000});
  assert.equal(f.counters.settle,1); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.reserveB,0);
  assert.throws(() => engine.getOrder({buyerId:'other',taskId:a.taskId}), /not found/);
});

test('budget determines the eligible seller and request identity binds inputs', async t => {
  const f = fixture(t), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill({...f.input,cap:9_000_000});
  assert.equal(a.delivery.code,'B-code'); assert.equal(a.quotes.find(q => q.sellerId === 'A').rejection,'budget exceeded or invalid amount');
  await assert.rejects(() => engine.fulfill(f.input), /different input/);
});

test('definitive rejection permits B', async t => {
  const f = fixture(t,{rejectA:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input);
  assert.equal(a.delivery.code,'B-code'); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.reserveB,1); assert.equal(f.counters.settle,1);
});

test('lost acceptance finds A original order', async t => {
  const f = fixture(t,{lostA:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input);
  assert.equal(a.delivery.code,'A-code'); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.reserveB,0);
});

test('unknown seller status never buys from B, even across restart', async t => {
  const f = fixture(t,{unknownA:true}); let engine = f.open();
  const a = await engine.fulfill(f.input); assert.equal(a.status,'seller_pending'); engine.close(); engine = f.open(); t.after(() => engine.close());
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.status,'seller_pending'); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.reserveB,0); assert.equal(f.counters.settle,0);
});

test('delivery response loss retries the same order without another payment', async t => {
  const f = fixture(t,{loseDelivery:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input); assert.equal(a.status,'paid');
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.delivery.code,'A-code'); assert.equal(f.counters.settle,1); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.deliver,2);
});

test('restart after lost settlement response reconciles receipt before delivery', async t => {
  const f = fixture(t,{lostPayment:true,paymentUnknown:true}); let engine = f.open();
  const a = await engine.fulfill(f.input); assert.equal(a.status,'settling'); assert.equal(f.counters.deliver,0); engine.close();
  f.options.paymentUnknown = false; engine = f.open(); t.after(() => engine.close());
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.delivery.code,'A-code'); assert.equal(f.counters.settle,1); assert.equal(f.counters.reserveA,1);
});

test('concurrent duplicate requests share a single reservation and payment', async t => {
  const f = fixture(t), engine = f.open(); t.after(() => engine.close());
  const all = await Promise.all(Array.from({length:10}, () => engine.fulfill(f.input)));
  assert.equal(new Set(all.map(x => x.taskId)).size,1); assert.ok(all.every(x => x.status === 'delivered'));
  assert.equal(f.counters.reserveBudget,1); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.settle,1);
});


test('no eligible seller holds budget until expiry then releases it', async t => {
  const f = fixture(t), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill({...f.input,cap:8_000_000});
  assert.equal(a.status,'awaiting_expiry'); assert.equal(f.account.reserved,8_000_000);
  f.clock.now = (f.input.expiry + 1) * 1000;
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.status,'expired'); assert.equal(f.account.reserved,0); assert.equal(f.counters.settle,0);
});

test('expired unknown merchant releases budget without switching seller', async t => {
  const f = fixture(t,{unknownA:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input); assert.equal(a.status,'seller_pending');
  f.clock.now = (f.input.expiry + 1) * 1000;
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.status,'expired'); assert.equal(f.account.reserved,0); assert.equal(f.counters.reserveB,0); assert.equal(f.counters.settle,0);
});

test('expiry reconciles a previously paid task before release', async t => {
  const f = fixture(t,{lostPayment:true,paymentUnknown:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input); assert.equal(a.status,'settling');
  f.clock.now = (f.input.expiry + 1) * 1000; f.options.paymentUnknown = false;
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.status,'delivered'); assert.equal(f.counters.settle,1); assert.equal(f.account.balance,10_500_000);
});


test('independent engine instances cannot both operate the same task', async t => {
  const f = fixture(t), one = f.open(), two = f.open(); t.after(() => { one.close(); two.close(); });
  const [a,b] = await Promise.all([one.fulfill(f.input),two.fulfill(f.input)]);
  assert.equal(a.taskId,b.taskId); assert.equal(f.counters.reserveBudget,1); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.settle,1);
  assert.equal(two.getOrder({buyerId:f.input.buyerId,taskId:a.taskId}).status,'delivered');
});

test('dead process lock is recovered without a second merchant attempt', async t => {
  const f = fixture(t,{unknownA:true}); let engine = f.open();
  const a = await engine.fulfill(f.input); engine.close();
  const db = new DatabaseSync(f.dbPath);
  db.prepare('UPDATE tasks SET owner = ?, owner_pid = ? WHERE task_id = ?').run('crashed-worker',2147483647,a.taskId); db.close();
  engine = f.open(); t.after(() => engine.close()); f.options.unknownA = false;
  const b = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(b.status,'delivered'); assert.equal(f.counters.reserveA,1); assert.equal(f.counters.reserveB,0);
});


test('request replay keeps the original expiry even if server generates a later deadline', async t => {
  const f = fixture(t,{unknownA:true}), engine = f.open(); t.after(() => engine.close());
  const a = await engine.fulfill(f.input);
  const b = await engine.fulfill({...f.input,expiry:f.input.expiry+300});
  assert.equal(a.taskId,b.taskId); assert.equal(f.counters.reserveA,1);
  f.clock.now = (f.input.expiry+1)*1000;
  const c = await engine.resume({buyerId:f.input.buyerId,taskId:a.taskId});
  assert.equal(c.status,'expired'); assert.equal(f.account.reserved,0);
});


test('restart retries budget reservation only after definitive absence', async t => {
  const f = fixture(t,{reserveBudgetUnknown:true}); let engine = f.open();
  const first = await engine.fulfill(f.input);
  assert.equal(first.status, 'reserving_budget'); assert.equal(f.counters.reserveBudget, 1);
  engine.close(); f.options.reserveBudgetUnknown = false;
  engine = f.open(); t.after(() => engine.close());
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(result.status, 'delivered'); assert.equal(f.counters.reserveBudget, 2);
  assert.ok(result.timeline.some(e => e.type === 'budget_reservation_retried'));
  assert.ok(result.quotes.every(q => q.requestedAt && q.receivedAt));
});

test('settlement replay needs definitive absence and uses original quote after restart', async t => {
  const f = fixture(t,{settlementNotDispatched:true}); let engine = f.open();
  const first = await engine.fulfill(f.input);
  assert.equal(first.status, 'settling'); assert.equal(f.counters.settle, 1); engine.close();
  f.options.settlementNotDispatched = false; engine = f.open();
  const unknown = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(unknown.status, 'settling'); assert.equal(f.counters.settle, 1); engine.close();
  f.options.settlementAbsent = true; engine = f.open(); t.after(() => engine.close());
  const final = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(final.status, 'delivered'); assert.equal(f.counters.settle, 2);
  assert.equal(f.counters.reserveA, 1); assert.equal(f.counters.reserveB, 0);
  assert.ok(final.timeline.some(e => e.type === 'settlement_retried'));
});

test('expired quote is not replayed even if settlement is definitely absent', async t => {
  const f = fixture(t,{settlementNotDispatched:true,settlementAbsent:true}), engine = f.open(); t.after(() => engine.close());
  const first = await engine.fulfill(f.input);
  assert.equal(first.status, 'settling'); assert.equal(f.counters.settle, 1);
  f.options.settlementNotDispatched = false;
  f.clock.now = (f.input.expiry + 1) * 1000;
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(result.status, 'expired'); assert.equal(f.counters.settle, 1); assert.equal(f.counters.reserveB, 0);
});

test('status recovery is recorded without repeated identical pending events', async t => {
  const f = fixture(t,{unknownA:true}), engine = f.open(); t.after(() => engine.close());
  const first = await engine.fulfill(f.input);
  await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  const pending = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(pending.timeline.filter(e => e.type === 'seller_status_unresolved').length, 1);
  assert.equal(pending.timeline.filter(e => e.type === 'seller_status_checked' && e.status === 'unknown').length, 1);
  f.options.unknownA = false;
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.ok(result.timeline.some(e => e.type === 'seller_status_checked' && e.status === 'accepted'));
  assert.equal(result.status,'delivered'); assert.equal(f.counters.reserveB,0);
});

test('confirmed release notification retries after restart using recovered receipt', async t => {
  const f = fixture(t,{unknownA:true}); let notifications = 0;
  f.sellers[0].cancel = async ({receipt}) => { notifications++; assert.equal(receipt.txHash,'0xrelease'); return {status: notifications === 1 ? 'unknown' : 'expired'}; };
  f.vault.getRelease = async () => ({status:'released',txHash:'0xrelease'});
  let engine = f.open(); const first = await engine.fulfill(f.input);
  f.clock.now = (f.input.expiry + 1) * 1000;
  const released = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(released.status,'expired'); assert.equal(released.releaseNotification.status,'pending'); assert.equal(notifications,1);
  engine.close(); engine = f.open(); t.after(() => engine.close());
  const done = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(done.releaseNotification.status,'confirmed'); assert.equal(notifications,2); assert.equal(f.counters.reserveB,0);
});

test('quote expiry prevents settlement retry even before task expiry', async t => {
  const f = fixture(t,{settlementNotDispatched:true,settlementAbsent:true});
  for (const seller of f.sellers) {
    const quote = seller.quote;
    seller.quote = async input => ({...await quote(input), expiry:Math.floor(f.clock.now/1000)+10});
  }
  const engine = f.open(); t.after(() => engine.close());
  const first = await engine.fulfill(f.input);
  f.options.settlementNotDispatched = false; f.clock.now += 11_000;
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(result.status,'settling'); assert.equal(f.counters.settle,1); assert.equal(f.counters.reserveB,0);
});

test('unknown budget state never resubmits a reservation', async t => {
  const f = fixture(t,{reserveBudgetUnknown:true});
  f.vault.getTask = async () => ({status:'unknown'});
  const engine = f.open(); t.after(() => engine.close());
  const first = await engine.fulfill(f.input);
  f.options.reserveBudgetUnknown = false;
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(result.status,'reserving_budget'); assert.equal(f.counters.reserveBudget,1);
});

test('release committed before crash is rediscovered and merchant is notified', async t => {
  const f = fixture(t,{unknownA:true}); let engine = f.open();
  const first = await engine.fulfill(f.input); engine.close();
  f.clock.now = (f.input.expiry + 1) * 1000;
  f.vault.getTask = async () => ({status:'released'});
  f.vault.getRelease = async () => ({status:'released', txHash:'0xrelease'});
  let attempts = 0;
  f.sellers[0].cancel = async ({receipt}) => { attempts++; assert.equal(receipt.txHash,'0xrelease'); return {status:'expired'}; };
  engine = f.open(); t.after(() => engine.close());
  const result = await engine.resume({buyerId:f.input.buyerId,taskId:first.taskId});
  assert.equal(result.status,'expired'); assert.equal(result.releaseNotification.status,'confirmed'); assert.equal(attempts,1);
});

test('a synthetic translation service uses the same fallback, settlement and delivery flow', async t => {
  const requirements = {category:'translation',description:'Translate one page',constraints:{language:'tr',certified:true},maxDeliverySeconds:12};
  const product = {category:'translation',description:'Translate one page',attributes:{language:'tr',certified:true}};
  const f = fixture(t,{rejectA:true,validateOffer:({requirements:r,quote}) =>
    quote.product.description === r.description && Object.entries(r.constraints).every(([k,v])=>quote.product.attributes[k] === v)});
  for (const seller of f.sellers) {
    const quote = seller.quote;
    seller.quote = async input => ({...await quote(input),product});
    seller.deliver = async () => ({kind:'document',value:'translation-demo.txt'});
  }
  const engine=f.open(); t.after(()=>engine.close());
  const args={...f.input,requirements};
  const delivered=await engine.fulfill(args);
  assert.equal(delivered.status,'delivered'); assert.deepEqual(delivered.delivery,{kind:'document',value:'translation-demo.txt'});
  assert.deepEqual(delivered.attempts.map(a=>a.status),['rejected','accepted']);
  assert.equal((await engine.fulfill(args)).txHash,delivered.txHash);
  assert.equal(f.counters.settle,1);
  const unknownRequired=await engine.fulfill({...args,requestId:'requires-rush',requirements:{...requirements,constraints:{...requirements.constraints,rush:true}}});
  assert.equal(unknownRequired.status,'awaiting_expiry');
  assert.equal(unknownRequired.attempts.length,0);
  assert.equal(f.counters.settle,1);
});

test('a reserved pre-v2 task resumes with its original signed terms and order identity', async t => {
  const {hashLegacyEsimTerms} = await import('@oldubitti/protocol');
  const f = fixture(t,{reserveBudgetUnknown:true});
  let engine=f.open();
  const original=await engine.fulfill(f.input);
  engine.close();
  const digest=hashLegacyEsimTerms(f.input.requirements);
  const db=new DatabaseSync(f.dbPath);
  const row=db.prepare('SELECT state_json,input_json FROM tasks WHERE task_id=?').get(original.taskId);
  const oldInput=JSON.parse(row.input_json), state=JSON.parse(row.state_json);
  delete oldInput.termsVersion;
  oldInput.requirements=f.input.requirements;
  state.termsHash=digest;
  db.prepare('UPDATE tasks SET state_json=?,input_json=? WHERE task_id=?').run(JSON.stringify(state),JSON.stringify(oldInput),original.taskId);
  db.close();
  f.options.reserveBudgetUnknown=false;
  engine=f.open(); t.after(()=>engine.close());
  const resumed=await engine.fulfill(f.input);
  assert.equal(resumed.status,'delivered');
  assert.equal(resumed.termsHash,digest);
  assert.equal(resumed.taskId,original.taskId);
  assert.equal(f.counters.settle,1);
});
