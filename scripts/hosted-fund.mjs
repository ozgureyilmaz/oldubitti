// OpenAI assisted with the local MetaMask review flow. Bind only to loopback.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { parseEther } from 'viem';
import { client, readVault, vaultAddress, usdc } from '../hosted/fuji.js';
import { encodeHeader, fundingAmount, terms, resource } from '../hosted/x402.js';

const local = new URL('../.oldubitti/hosted/',import.meta.url);
const data = name => readFile(new URL(name,local),'utf8').then(JSON.parse);
const [review,identities,invites,owner,html] = await Promise.all([
  data('grant.json'),data('identities.json'),data('invites.json'),readVault('owner'),
  readFile(new URL('hosted-fund.html',import.meta.url),'utf8'),
]);
const expected = {owner, vaultAddress, usdc, agent:identities.agent, chainId:43113, amount:String(fundingAmount)};
const grant = review.transaction;
if (grant.to.toLowerCase() !== vaultAddress.toLowerCase() || !/^0x[0-9a-fA-F]+$/.test(grant.data))
  throw Error('Unsigned grant does not match the deployed vault');

async function call(signature) {
  const response = await fetch(resource.url,{method:'POST',redirect:'error',headers:{
    authorization:'Bearer '+invites.funding,
    ...(signature ? {'payment-signature':encodeHeader(signature)} : {})
  }});
  const result = await response.json();
  if (response.status === 402) return {challenge:JSON.parse(Buffer.from(response.headers.get('payment-required'),'base64')),status:402};
  return {result,status:response.status};
}

let signed;
const server = createServer(async (req,res) => {
  const host = '127.0.0.1:'+server.address().port;
  const origin = 'http://'+host;
  const headers = {'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  const json = (status,value) => {res.writeHead(status,{...headers,'content-type':'application/json'});res.end(JSON.stringify(value));};
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== origin)) return json(403,{error:'Local access only'});
  try {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200,{...headers,'content-type':'text/html; charset=utf-8'});
      return res.end(html);
    }
    if (req.method === 'GET' && req.url === '/setup') {
      const [gas,grantId,payment] = await Promise.all([
        client.getBalance({address:identities.agent}),readVault('currentGrantId'),call()
      ]);
      const existing = grantId > 0n ? await readVault('grants',[grantId]) : null;
      if (existing && (existing[0].toLowerCase() !== identities.agent.toLowerCase() || existing[6])) {
        return json(409,{error:'Kasada farklı veya iptal edilmiş bir harcama yetkisi var.'});
      }
      const remaining = gas < parseEther('0.02') ? parseEther('0.02') - gas : 0n;
      return json(200,{expected, grantData:grant.data, grantApplied:!!existing, gasValue:'0x'+remaining.toString(16),
        gasAvax:(Number(remaining)/1e18).toFixed(5), terms, payment});
    }
    if (req.method === 'POST' && req.url === '/payment' && req.headers.origin === origin
        && req.headers['content-type'] === 'application/json') {
      let body = '';
      for await (const part of req) {
        body += part;
        if (body.length > 4096) return json(413,{error:'İstek çok büyük.'});
      }
      const input = JSON.parse(body);
      if (input.payload) signed = input;
      const result = await call(signed);
      if (result.status === 402 || result.status === 200) signed = null;
      return json(200,result);
    }
    return json(404,{error:'Bulunamadı.'});
  } catch {
    return json(503,{error:'Fuji veya canlı ödeme servisine ulaşılamadı.'});
  }
});
server.listen(Number(process.env.OLDUBITTI_SIGN_PORT || 0),'127.0.0.1',() =>
  console.log('http://127.0.0.1:'+server.address().port+'/'));
