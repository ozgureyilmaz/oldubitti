// Local API simulations of two agent trial profiles. This does not invoke either agent.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { startDemo } from '../demo/server.mjs';

const requirements = {category:'esim', description:'eSIM mobile data', constraints:{country:'DE',dataGB:5,days:7}};
// Deliberately identical across sessions: the buyer scope must keep the tasks distinct.
const requestId = 'agent-rehearsal-stable-request';
const demo = await startDemo();
const trials = [];
try {
  async function createBuyer() {
    const response = await fetch(demo.url + '/api/session');
    assert.equal(response.status,200);
    const cookie = response.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie, 'fresh session cookie');
    const initial = await response.json();
    assert.equal(initial.ready,false);
    return async (path, body, expected=200) => {
      const response = await fetch(demo.url + '/api/' + path, {
        method:body === undefined ? 'GET' : 'POST',
        headers:{cookie, ...(body === undefined ? {} : {'content-type':'application/json'})},
        ...(body === undefined ? {} : {body:JSON.stringify(body)})
      });
      const result = await response.json();
      assert.equal(response.status,expected,JSON.stringify(result));
      return result;
    };
  }
  for (const profile of ['Dot profile', 'Grokbot profile']) {
    const call = await createBuyer();
    const prepared = await call('prepare',{});
    assert.deepEqual([prepared.free,prepared.reserved],[20_000_000,0]);
    const {quotes} = await call('quotes',{requirements});
    assert.equal(quotes.length,2);
    assert.deepEqual(quotes.map(q=>q.sellerId),['A','B']);
    assert.ok(quotes.every(q=>typeof q.signature === 'string'));
    const input = {requestId,requirements,cap:10_000_000,scenario:'normal'};
    const started = performance.now();
    const first = await call('purchase',input);
    const purchaseToDeliveryMs = Math.round(performance.now() - started);
    assert.equal(first.status,'delivered');
    assert.equal(first.receipt.network,'local-anvil');
    assert.deepEqual([first.receipt.sellerNet,first.receipt.platformFee,first.receipt.released],[9_000_000,500_000,500_000]);
    assert.deepEqual([first.free,first.reserved],[10_500_000,0]);
    assert.ok(first.delivery?.code || first.delivery?.value);
    const retry = await call('purchase',input);
    const retrieved = await call('order?taskId=' + encodeURIComponent(first.taskId));
    const resumed = await call('resume',{taskId:first.taskId});
    for (const repeat of [retry,retrieved,resumed]) {
      assert.equal(repeat.taskId,first.taskId);
      assert.deepEqual(repeat.receipt,first.receipt);
      assert.deepEqual(repeat.delivery,first.delivery);
      assert.deepEqual([repeat.free,repeat.reserved],[10_500_000,0]);
    }
    trials.push({profile,call,taskId:first.taskId,receipt:first.receipt,purchaseToDeliveryMs});
  }
  assert.notEqual(trials[0].taskId,trials[1].taskId);
  assert.notEqual(trials[0].receipt.vaultAddress.toLowerCase(),trials[1].receipt.vaultAddress.toLowerCase());
  assert.notEqual(trials[0].receipt.txHash,trials[1].receipt.txHash);
  await trials[0].call('order?taskId=' + encodeURIComponent(trials[1].taskId),undefined,404);
  await trials[1].call('order?taskId=' + encodeURIComponent(trials[0].taskId),undefined,404);
  await trials[0].call('resume',{taskId:trials[1].taskId},404);
  await trials[1].call('resume',{taskId:trials[0].taskId},404);
  console.log('LOCAL API SIMULATION ONLY — no Dot/Grokbot invocation, no Fuji transaction');
  for (const t of trials) console.log(JSON.stringify({profile:t.profile,taskId:t.taskId,vault:t.receipt.vaultAddress,txHash:t.receipt.txHash,freeMicroUsdc:10_500_000,purchaseToDeliveryMs:t.purchaseToDeliveryMs,replay:'same task, receipt and test delivery',crossSessionReadAndResume:'404'}));
  console.log('PASS: two isolated sessions; quote, purchase, replay, retrieval, resume and cross-session privacy');
} finally { await demo.close(); }
