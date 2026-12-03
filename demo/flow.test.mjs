import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startDemo } from './server.mjs';

let demo;
before(async () => { demo = await startDemo(); });
after(async () => { await demo?.close(); });
const requirements = {country:'DE',days:7,dataGB:5};
async function buyer(base = demo.url) {
  const session = await fetch(base + '/api/session');
  const cookie = session.headers.get('set-cookie').split(';')[0];
  await session.json();
  const request = async (path, body, expected = 200) => {
    const response = await fetch(base + '/api/' + path, {method:body ? 'POST':'GET',
      headers:{cookie,'content-type':'application/json'},body:body && JSON.stringify(body)});
    const data = await response.json();
    assert.equal(response.status,expected, JSON.stringify(data));
    return data;
  };
  return request;
}
const cases = [
  ['normal',10,'delivered','A',9_000_000],
  ['normal',9,'delivered','B',8_000_000],
  ['reject',10,'delivered','B',8_000_000],
  ['lost-accept',10,'delivered','A',9_000_000],
  ['unresolved',10,'seller_pending',null,0],
  ['lost-delivery',10,'delivered','A',9_000_000],
  ['normal',8,'awaiting_expiry',null,0]
];
for (const [scenario,cap,status,winner,net] of cases) {
  test(scenario + ' / ' + cap + ' USDC', async t => {
    const api = await buyer();
    assert.equal((await api('prepare',{})).free,20_000_000);
    const input = {requestId:randomUUID(),requirements,cap:cap * 1_000_000,scenario};
    const wallets = [...demo.chain.payouts,demo.chain.platform];
    const before = await Promise.all(wallets.map(demo.chain.tokenBalance));
    const start = performance.now();
    let result = await api('purchase',input);
    if (scenario === 'lost-delivery') {
      assert.equal(result.status,'paid');
      result = await api('resume',{taskId:result.taskId});
    }
    const elapsed = Math.round(performance.now() - start);
    assert.equal(result.status,status, JSON.stringify(result.timeline));
    const repeat = await api('purchase',input);
    assert.equal(repeat.taskId,result.taskId);
    assert.equal(repeat.txHash,result.txHash);
    assert.deepEqual(repeat.delivery,result.delivery);
    assert.equal((await api('order?taskId=' + result.taskId)).status,status);
    assert.equal(result.free,20_000_000 - (winner ? net + 500_000 : cap * 1_000_000));
    assert.equal(result.reserved,winner ? 0 : cap * 1_000_000);
    assert.deepEqual(result.attempts.map(a => a.sellerId),
      scenario === 'reject' ? ['A','B'] : scenario === 'unresolved' ? ['A'] : winner ? [winner] : []);
    const after = await Promise.all(wallets.map(demo.chain.tokenBalance));
    assert.deepEqual(after.map((n,i) => n - before[i]),[winner === 'A' ? net : 0, winner === 'B' ? net : 0,winner ? 500_000 : 0]);
    if (winner) {
      assert.match(result.delivery.code,new RegExp('^DEMO-' + winner + '-'));
      assert.equal(result.receipt.released,input.cap - net - 500_000);
      assert.equal(result.receipt.network,'local-anvil');
      t.diagnostic('POST purchase to test code including retry ' + elapsed + ' ms');
    }
  });
}
test('quote before preparation, session ownership and cross-origin checks',async () => {
  const a = await buyer(), b = await buyer();
  assert.deepEqual((await a('quotes',{requirements})).quotes.map(q=>q.sellerNet),[9_000_000,8_000_000]);
  assert.equal((await a('session')).ready,false);
  await a('prepare',{});
  await b('prepare',{});
  const input = {requestId:'same',requirements,cap:10_000_000};
  const [first,second] = await Promise.all([a('purchase',input),a('purchase',input)]);
  assert.equal(first.txHash,second.txHash);
  await b('order?taskId=' + first.taskId,undefined,404);
  await b('resume',{taskId:first.taskId},404);
  const third = await b('purchase',input);
  assert.notEqual(first.taskId,third.taskId);
  assert.notEqual(first.receipt.vaultAddress,third.receipt.vaultAddress);
  assert.equal((await fetch(demo.url + '/api/prepare',{method:'POST',headers:{origin:'http://elsewhere.invalid'}})).status,403);
});

test('unresolved seller hold expires in the background and restores 20 USDC', async () => {
  const drill = await startDemo({taskSeconds:2,reconcileMs:200});
  try {
    const api = await buyer(drill.url);
    await api('prepare',{});
    const initial = await api('purchase',{requestId:'ttl',requirements,scenario:'unresolved',cap:10_000_000});
    assert.equal(initial.status,'seller_pending');
    const end = Date.now() + 9000;
    let result = initial;
    while (Date.now() < end && result.releaseNotification?.status !== 'confirmed') {
      await new Promise(resolve => setTimeout(resolve,200));
      result = await api('order?taskId=' + initial.taskId);
    }
    assert.equal(result.status,'expired',JSON.stringify(result.timeline));
    assert.equal(result.releaseNotification.status,'confirmed');
    assert.deepEqual([result.free,result.reserved],[20_000_000,0]);
    assert.deepEqual(result.attempts.map(a=>a.sellerId),['A']);
  } finally { await drill.close(); }
});

test('only supported mandatory requirements receive a signed mock merchant offer',async () => {
  const api=await buyer();
  const base={category:'esim',description:'eSIM mobile data',constraints:{days:7,dataGB:5,country:'DE'}};
  for (const request of [
    {category:'translation',description:'Translate a page',constraints:{language:'tr'}},
    {...base,constraints:{...base.constraints,voice:true}},
    {...base,description:'eSIM including unlimited calls'},
    {...base,maxDeliverySeconds:1},
  ]) {
    const {quotes}=await api('quotes',{requirements:request});
    assert.ok(quotes.every(q=>q.available===false && q.reason && !q.signature));
  }
  const {quotes}=await api('quotes',{requirements:{...base,maxDeliverySeconds:4}});
  assert.ok(quotes[0].signature); assert.equal(quotes[1].available,false);
  await api('quotes',{requirements:{...base,ignoredField:true}},400);
});
