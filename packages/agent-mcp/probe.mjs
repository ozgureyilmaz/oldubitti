import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const client = new Client({name:'oldubitti-connection-check',version:'1.0'});
await client.connect(new StreamableHTTPClientTransport(new URL('https://oldubitti-mcp.solodot.workers.dev/mcp')));
try {
  const {tools} = await client.listTools();
  assert.deepEqual(tools.map(t=>t.name).sort(), ['get_quotes','get_status']);
  const req={category:'esim',description:'eSIM mobile data',constraints:{country:'DE',days:7,dataGB:5}};
  const result=await client.callTool({name:'get_quotes',arguments:{requirements:req}});
  assert.ok(!result.isError, JSON.stringify(result.content));
  const {quotes}=JSON.parse(result.content[0].text);
  assert.deepEqual(quotes.map(q=>q.sellerNet+q.platformFee),[9500000,8500000]);
  const status=await client.callTool({name:'get_status',arguments:{}});
  assert.equal(JSON.parse(status.content[0].text).chain.chainId,43113);
  console.log('Connected. Public tools:',tools.map(t=>t.name).join(', '),'· Quotes: 9.50 and 8.50 test USDC · Fuji 43113');
} finally {await client.close();}
