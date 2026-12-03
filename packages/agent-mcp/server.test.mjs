import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import worker from './worker.mjs';
import { createOldubittiServer } from './server.mjs';

const requirements={category:'translation',description:'Translate one page',constraints:{language:'tr'}};
const taskId='0x'+'01'.repeat(32);
async function connect(t,options) {
  const [a,b]=InMemoryTransport.createLinkedPair();
  const server=createOldubittiServer(options);
  const client=new Client({name:'test',version:'1'});
  await server.connect(b);await client.connect(a);t.after(()=>client.close());return client;
}

test('public clients discover only read-only tools and route queries without credentials',async t=>{
  const calls=[];
  const client=await connect(t,{fetcher:async(url,init)=>{calls.push([url,init]);return Response.json({quotes:[]});}});
  assert.deepEqual((await client.listTools()).tools.map(x=>x.name).sort(),['get_quotes','get_status']);
  const result=await client.callTool({name:'get_quotes',arguments:{requirements}});
  assert.ok(!result.isError);
  assert.deepEqual(JSON.parse(calls[0][1].body).requirements,requirements);
  assert.equal(calls[0][1].headers.authorization,undefined);
  const refused=await client.callTool({name:'fulfill_purchase',arguments:{}});
  assert.ok(refused.isError);
  assert.equal(calls.length,1);
});
test('invited client preserves purchase/retry identity and private order scope',async t=>{
  const calls=[],token='aa'.repeat(32), input={requestId:'one-approved-intent',requirements,cap:9800000};
  const client=await connect(t,{token,fetcher:async(url,init)=>{calls.push([url,init]);return Response.json({taskId});}});
  for(const [name,args] of [['fulfill_purchase',input],['fulfill_purchase',input],['get_order',{taskId}],['resume_order',{taskId}]]) {
    assert.ok(!(await client.callTool({name,arguments:args})).isError);
  }
  assert.equal(calls[0][1].body,calls[1][1].body);
  assert.deepEqual(calls.map(([url])=>new URL(url).pathname),['/api/purchase','/api/purchase','/api/order','/api/resume']);
  assert.equal(new URL(calls[2][0]).searchParams.get('taskId'),taskId);
  assert.equal(JSON.parse(calls[3][1].body).taskId,taskId);
  assert.ok(calls.every(([url,x])=>new URL(url).origin==='https://oldubitti.solodot.io' && x.headers.authorization==='Bearer '+token && x.redirect==='manual'));
  assert.ok((await client.callTool({name:'fulfill_purchase',arguments:{...input,cap:10000001}})).isError);
  assert.equal(calls.length,4);
});
test('remote endpoint rejects credentials, foreign origins, and oversized requests',async()=>{
  const url='https://oldubitti-mcp.solodot.workers.dev/mcp';
  for(const headers of [{origin:'https://unknown.example'},{authorization:'Bearer dummy'}]) {
    assert.equal((await worker.fetch(new Request(url,{headers,method:'POST',body:'{}'}),{})).status,403);
  }
  assert.equal((await worker.fetch(new Request(url,{method:'POST',body:'x'.repeat(17000)}),{})).status,413);
});
test('a stdio agent can start the connector and discover its tools',async t=>{
  const client=new Client({name:'stdio-check',version:'1'});
  const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./stdio.mjs',import.meta.url))],env:{PATH:process.env.PATH,OLDUBITTI_INVITE:''}});
  await client.connect(transport);t.after(()=>client.close());
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name).sort(),['get_quotes','get_status']);
});
