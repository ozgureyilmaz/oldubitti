import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { privateKeyToAccount } from 'viem/accounts';
import { hashTerms, quoteTypedData } from '@oldubitti/protocol';
import { createSellerClient } from './seller-client.mjs';

const account = privateKeyToAccount(`0x${'01'.padStart(64, '0')}`);
const payout = `0x${'22'.repeat(20)}`;
const vaultAddress = `0x${'33'.repeat(20)}`;
const taskId = `0x${'44'.repeat(32)}`;
const txHash = `0x${'55'.repeat(32)}`;
const requirements = {country:'DE', days:7, dataGB:5};
const termsHash = hashTerms(requirements);

async function setup(t, mutate = q => q, id = 'A') {
  const seen = [];
  const q = { taskId, termsHash, sellerId:id, seller:account.address, payout, sellerNet:9000000, platformFee:500000, expiry:Math.floor(Date.now()/1000)+120, ...requirements, etaSeconds:3 };
  q.signature = await account.signTypedData(quoteTypedData(vaultAddress, q));
  const server = createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    const input = JSON.parse(body); seen.push({path:req.url, input, auth:req.headers.authorization});
    res.setHeader('content-type','application/json');
    if (req.url === '/quote') res.end(JSON.stringify(mutate(q)));
    else if (req.url === '/reserve' || req.url === '/status') res.end(JSON.stringify({status:'accepted',orderId:'A-1'}));
    else if (req.url === '/deliver') res.end(JSON.stringify({code:'DEMO-CODE'}));
    else if (req.url === '/expire') res.end(JSON.stringify({status:'expired'}));
    else {res.statusCode=503;res.end('{}');}
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const client = createSellerClient({id,url:`http://127.0.0.1:${server.address().port}`,signer:account.address,payout,bearerToken:'secret',vaultAddress});
  return { client, seen };
}

test('signed quote and order operations omit buyer session and preserve task/attempt IDs', async t => {
  const {client, seen} = await setup(t); const buyerId = 'private-capability';
  const quote = await client.quote({buyerId,taskId,requirements,termsHash});
  assert.equal(quote.sellerId,'A');
  const args = {buyerId,taskId,attemptId:'attempt-1',quote,scenario:'lost-accept'};
  assert.equal((await client.reserve(args)).orderId,'A-1');
  assert.equal((await client.status(args)).status,'accepted');
  assert.equal((await client.deliver({...args,orderId:'A-1',receipt:{txHash, other:'private'}})).code,'DEMO-CODE');
  assert.equal((await client.cancel({...args,receipt:{txHash}})).status,'expired');
  assert.ok(seen.every(entry => !JSON.stringify(entry.input).includes(buyerId)));
  assert.ok(seen.every(entry => entry.auth === 'Bearer secret' && entry.input.taskId === taskId));
  assert.equal(seen[1].input.attemptId,'attempt-1');
  assert.deepEqual(seen[3].input.receipt,{txHash});
});

test('wrong identity, tampered signed amount and expired quote are rejected', async t => {
  const wrongIdentity = await setup(t, q => ({...q, sellerId:'B'}));
  await assert.rejects(wrongIdentity.client.quote({taskId,requirements,termsHash}));
  const tampered = await setup(t, q => ({...q, sellerNet:q.sellerNet-1}));
  await assert.rejects(tampered.client.quote({taskId,requirements,termsHash}));
  const expired = await setup(t, q => ({...q, expiry:0}));
  await assert.rejects(expired.client.quote({taskId,requirements,termsHash}));
});

test('B ignores A fault scenarios; missing release proof is refused locally', async t => {
  const {client, seen} = await setup(t, q => q, 'B');
  const quote = await client.quote({taskId,requirements,termsHash});
  const input = {taskId,attemptId:'b',quote,scenario:'reject'};
  await client.reserve(input);
  assert.equal(seen[1].input.scenario,'normal');
  await client.deliver({...input,orderId:'B-1',receipt:{txHash},scenario:'lost-delivery'});
  assert.equal(seen[2].input.scenario,'lost-delivery');
  await assert.rejects(client.cancel(input));
  assert.equal(seen.length,3);
});

test('HTTP failure and timeout throw instead of claiming definitive rejection', async t => {
  const server = createServer(async (req, res) => {
    if (req.url === '/reserve') { res.statusCode = 503; res.end('{}'); }
    else { await new Promise(resolve => setTimeout(resolve, 100)); res.end('{}'); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const client = createSellerClient({id:'A',url:`http://127.0.0.1:${server.address().port}`,signer:account.address,payout,bearerToken:'secret',vaultAddress,timeoutMs:20});
  await assert.rejects(client.reserve({taskId,attemptId:'a',quote:{}}));
  await assert.rejects(client.status({taskId,attemptId:'a'}));
  assert.throws(() => createSellerClient({id:'A',url:'http://external.example',signer:account.address,payout,bearerToken:'secret',vaultAddress}));
});

test('canonical terms bind all conditions and preserve the old three-field hash only for legacy jobs', async () => {
  const {normalizeRequirements,hashLegacyEsimTerms}=await import('@oldubitti/protocol');
  const base=normalizeRequirements(requirements);
  const reverse={...base,constraints:{days:7,dataGB:5,country:'DE'}};
  assert.equal(hashTerms(reverse),hashTerms(requirements));
  for (const changed of [{...base,category:'other'}, {...base,description:'other'}, {...base,maxDeliverySeconds:10},
    {...base,constraints:{...base.constraints,calls:true}}]) {
    assert.notEqual(hashTerms(base),hashTerms(changed));
    assert.throws(()=>hashLegacyEsimTerms(changed));
  }
  assert.notEqual(hashTerms(base),hashLegacyEsimTerms(requirements));
  assert.throws(()=>normalizeRequirements({...requirements,voice:true}));
});
