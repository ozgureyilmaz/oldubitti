import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { normalizeRequirements } from '@oldubitti/protocol';

const apiOrigin = 'https://oldubitti.solodot.io';
const requirements = z.strictObject({
  category: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  description: z.string().trim().min(1).max(512),
  constraints: z.record(z.string(), z.union([z.string(), z.int(), z.boolean()])),
  maxDeliverySeconds: z.int().positive().optional()
});
const taskId = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
const read = { readOnlyHint: true, openWorldHint: true };
const spend = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true };

// All upstream destinations are fixed. Credentials come only from the local
// process and are sent only for private calls, never as tool arguments.
export function createOldubittiServer({ token, fetcher = fetch } = {}) {
  if (token && !/^[a-f0-9]{64}$/i.test(token)) throw new Error('Invalid Oldubitti invitation format.');
  const server = new McpServer({ name: 'oldubitti', version: '0.1.0' });
  async function call(path, { body, privateCall = false } = {}) {
    const headers = { accept: 'application/json' };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (privateCall) headers.authorization = 'Bearer ' + token;
    const res = await fetcher(apiOrigin + path, {
      method: body === undefined ? 'GET' : 'POST', headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual', signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) {
      const messages = {401:'Invitation invalid or expired.',403:'This session cannot authorize this operation.',
        404:'Order not found in this session.',409:'Checkout unavailable or request conflicts with an existing task.',
        429:'Rate limited. Wait before retrying.'};
      throw new Error(messages[res.status] ?? `Oldubitti returned HTTP ${res.status}.`);
    }
    return res.json();
  }
  function tool(name, options, fn) {
    server.registerTool(name, options, async input => {
      try {
        const result = await fn(input);
        return { content: [{type:'text', text:JSON.stringify(result)}] };
      } catch (error) {
        const retry = !options.annotations.readOnlyHint ? ' If the outcome is unclear, retry only the original intent with the same identifiers.' : '';
        return { isError:true, content:[{type:'text',text:error.message + retry}] };
      }
    });
  }
  tool('get_quotes', {
    description:'Compare simulated merchant offers without spending. The Germany eSIM example uses category "esim", description "eSIM mobile data" and constraints {country:"DE",days:7,dataGB:5}. Prices are integer micro-USDC. Quotes are previews.',
    inputSchema:z.strictObject({requirements}), annotations:read
  }, ({requirements:input}) => call('/api/quotes',{body:{requirements:normalizeRequirements(input)}}));
  tool('get_status', {
    description:'Read Fuji vault status, merchant URLs and the current session’s checkout availability.',
    inputSchema:z.strictObject({}), annotations:read
  }, async () => {
    const {network,chain,stores,canPurchase,ready} = await call('/api/session',{privateCall:!!token});
    return {network,chain,stores,canPurchase,ready};
  });
  if (token) {
    tool('fulfill_purchase', {
      description:'Spend authorized Fuji test USDC for one user-approved purchase. Create one requestId per intent and reuse it on retry. cap is integer micro-USDC (10 USDC = 10000000). Check user approval and budget before calling.',
      inputSchema:z.strictObject({requirements,requestId:z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),cap:z.int().min(1).max(10000000)}),annotations:spend
    }, ({requirements:input,requestId,cap}) => call('/api/purchase',{privateCall:true,body:{requirements:normalizeRequirements(input),requestId,cap}}));
    tool('get_order', {
      description:'Read an existing task and its receipt or private test delivery from the invited session.',
      inputSchema:z.strictObject({taskId}), annotations:read
    }, ({taskId}) => call('/api/order?taskId='+encodeURIComponent(taskId),{privateCall:true}));
    tool('resume_order', {
      description:'Continue an already authorized task using its original taskId. May complete its payment or delivery. Never start a replacement purchase while the outcome is unknown.',
      inputSchema:z.strictObject({taskId}),annotations:spend
    }, ({taskId}) => call('/api/resume',{privateCall:true,body:{taskId}}));
  }
  return server;
}
