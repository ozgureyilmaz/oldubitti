import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createOldubittiServer } from './server.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/mcp') return new Response('See https://oldubitti.solodot.io/connect for setup.',{status:404});
    const origin=request.headers.get('origin');
    if (origin && origin !== url.origin && origin !== 'https://oldubitti.solodot.io') return new Response('Unrecognized origin',{status:403});
    if (request.headers.has('authorization')) return new Response('Public read-only endpoint. Use the local connector for invitations.',{status:403});
    if (request.method !== 'POST') return new Response(null,{status:405,headers:{Allow:'POST'}});
    if (env.MCP_LIMIT && !(await env.MCP_LIMIT.limit({key:request.headers.get('cf-connecting-ip') || 'anonymous'})).success)
      return new Response('Too many requests',{status:429,headers:{'retry-after':'60'}});
    if (Number(request.headers.get('content-length')) > 16384) return new Response('Request too large',{status:413});
    const reader=request.body?.getReader();
    const decoder=new TextDecoder();
    let bytes=0, text='';
    if (reader) {
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        bytes+=value.length;
        if (bytes>16384) {await reader.cancel();return new Response('Request too large',{status:413});}
        text+=decoder.decode(value,{stream:true});
      }
    }
    let message;
    try { message=JSON.parse(text+decoder.decode()); }
    catch {return Response.json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},{status:400});}
    const server=createOldubittiServer();
    const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    await server.connect(transport);
    try {return await transport.handleRequest(request,{parsedBody:message});}
    finally {await server.close();}
  }
};
