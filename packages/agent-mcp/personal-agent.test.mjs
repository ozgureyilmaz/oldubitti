import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { normalizeRequirements } from '@oldubitti/protocol';
import { getQuotes, getStatus } from '../../apps/buyer/public/agents/connector.mjs';

const spec = JSON.parse(await readFile(new URL('../../apps/buyer/public/agents/openapi.json',import.meta.url),'utf8'));
const quote = spec.paths['/api/quotes'].post;
const status = spec.paths['/api/session'].get;

test('personal agent contract describes the public connector and a valid first request', () => {
  assert.equal(spec.openapi,'3.1.0');
  assert.deepEqual(Object.keys(spec.paths).sort(),['/api/quotes','/api/session']);
  assert.deepEqual([quote.operationId,status.operationId],['get_quotes','get_status']);
  assert.deepEqual(spec.security,[]);
  assert.equal(spec.servers[0].url,'https://oldubitti.solodot.io');
  const {requirements} = quote.requestBody.content['application/json'].example;
  assert.deepEqual(normalizeRequirements(requirements),requirements);
  const verifyRefs = node => {
    if (!node || typeof node !== 'object') return;
    if (node.$ref) assert.ok(spec.components.schemas[node.$ref.split('/').at(-1)]);
    Object.values(node).forEach(verifyRefs);
  };
  verifyRefs(spec);
});

test('basic connector executes the specified requests without browser credentials', async t => {
  const calls=[];
  const {requirements}=quote.requestBody.content['application/json'].example;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options});
    return Response.json(url.endsWith('/quotes') ? {quotes:[]} :
      {network:'fuji',ready:false,canPurchase:false,stores:[],chain:{chainId:43113},unrelated:'dropped'});
  });
  assert.deepEqual(await getQuotes(requirements),{quotes:[]});
  assert.deepEqual(await getStatus(),{network:'fuji',ready:false,canPurchase:false,stores:[],chain:{chainId:43113}});
  assert.deepEqual(calls.map(c=>c.url),Object.keys(spec.paths).map(p=>spec.servers[0].url+p));
  assert.equal(calls[0].options.method,'POST');
  assert.deepEqual(JSON.parse(calls[0].options.body),{requirements});
  for (const {options} of calls) {
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'manual');
    assert.equal(options.headers.authorization,undefined);
  }
});

test('unavailable upstream does not produce example offers',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429}));
  await assert.rejects(()=>getQuotes({}),/HTTP 429/);
});
