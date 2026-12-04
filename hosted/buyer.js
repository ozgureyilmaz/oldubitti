import { personalSeller } from './personal-seller.js';
import { normalizeRequirements } from '@oldubitti/protocol';
import { validateEsimOffer } from '@oldubitti/merchant/product';
import { auth, cookie, getPrincipal } from './auth.js';
import { encodeHeader } from './x402.js';
import { personalFundingInput, personalFundPath } from './personal-funding.js';
export { PersonalFundingIntent } from './personal-funding-object.js';
export { DemoMerchant, VaultDemo } from './state.js';
import { deployTx, vaultAddress, usdc, vaultStatus } from './fuji.js';

export const json = (body, status=200, headers={}) => Response.json(body, {status, headers:{
  'cache-control':'no-store', 'x-content-type-options':'nosniff', ...headers
}});
const bad = (status,message) => Object.assign(new Error(message), {status});
export async function readBody(request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') throw bad(415,'JSON gerekli.');
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = '', bytes = 0;
  while (reader) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) { await reader.cancel(); throw bad(413,'İstek çok büyük.'); }
    text += decoder.decode(value,{stream:true});
  }
  try {
    const body = JSON.parse(text + decoder.decode());
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {}
  throw bad(400,'Geçersiz JSON.');
}

let statusCache;
async function status() {
  if (statusCache?.expires > Date.now()) return statusCache.data;
  try {
    const state = await vaultStatus();
    statusCache = {expires:Date.now()+10_000, data:{...state, deployTx, status:'reachable'}};
    return statusCache.data;
  } catch { return {vaultAddress, token:usdc, deployTx, status:'unavailable'}; }
}

function readOnlyQuotes(requirements) {
  return ['A','B'].map(sellerId => {
    const reason = validateEsimOffer({requirements,sellerId});
    if (reason !== true) return {sellerId,available:false,reason};
    return {sellerId, sellerNet:sellerId === 'A' ? 9_000_000 : 8_000_000, platformFee:500_000,
      etaSeconds:sellerId === 'A' ? 3 : 8, mock:true, preview:true};
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) return json({error:'Farklı kaynak.'},403);
      if (env.PUBLIC_LIMIT && !(await env.PUBLIC_LIMIT.limit({key:request.headers.get('cf-connecting-ip') || 'unknown'})).success) {
        return json({error:'Bir dakika sonra tekrar deneyin.'},429,{'retry-after':'60'});
      }
      if (request.method === 'POST' && url.pathname === personalFundPath) {
        const input = personalFundingInput(await readBody(request));
        const signature = request.headers.get('payment-signature');
        if (signature && signature.length > 4096) return json({error:'Payment signature is too large.'},400);
        const intent = env.PERSONAL_FUNDING.getByName(`${input.vault.toLowerCase()}:${input.intentId}`);
        const {status,result} = await intent.fund(input,url.origin,signature);
        if (result.challenge) return json({status:'signature_required',authorization:result.authorization},402,
          {'payment-required':encodeHeader(result.challenge)});
        if (result.proof) {
          const {transaction,payer,network} = result.proof;
          return json(result.proof,200,{'payment-response':encodeHeader({success:true,transaction,payer,network})});
        }
        if (result.pending) return json({status:'pending'},202,{'retry-after':'4'});
        if (result.expired) return json({status:'expired',error:'This Fuji payment intent expired without settling.'},410);
        return json(result,status);
      }
      if (request.method === 'POST' && url.pathname === '/api/personal-seller') {
        const result = await personalSeller(env,await readBody(request));
        return json(result.body ?? {error:'Merchant operation failed.'},result.status);
      }
      const state = env.VAULT_DEMO.getByName('fuji-vault-v1');
      const principal = getPrincipal(request,env);
      const role = principal?.role;
      const canPurchase = ['dot','grokbot','presenter'].includes(role);
      if (request.method === 'GET' && url.pathname === '/api/session') {
        const checkout = canPurchase ? await state.api('checkout') : null;
        const chain = await status();
        return json({ready:false, ...checkout?.result, canPurchase, presenter:role === 'presenter',
          hosted:true, network:'fuji', checkout:canPurchase ? 'authorized' : 'preview',
          ...(canPurchase ? {vaultAddress, sessionId:principal.sessionId, free:chain.free, reserved:chain.reserved} : {}), chain, stores:[
          {id:'A', url:env.STORE_A_URL},
          {id:'B', url:env.STORE_B_URL}
        ]});
      }
      if (request.method === 'POST' && url.pathname === '/api/activate') {
        const {token} = await readBody(request);
        const accepted = auth(token,env);
        if (!accepted || accepted.role === 'funding') return json({error:'Prova daveti geçersiz veya süresi dolmuş.'},401);
        return json({activated:true},200,{'set-cookie':cookie(token,accepted.expires-Math.floor(Date.now()/1000))});
      }
      if (request.method === 'POST' && url.pathname === '/api/logout') {
        return json({ok:true},200,{'set-cookie':cookie('',0)});
      }
      if (request.method === 'POST' && url.pathname === '/api/quotes') {
        const {requirements} = await readBody(request);
        return json({quotes:readOnlyQuotes(normalizeRequirements(requirements))});
      }
      const store = url.pathname.match(/^\/api\/seller-stats\/([AB])$/)?.[1];
      if (request.method === 'GET' && store) {
        const result = await state.sellerStats(store);
        return result ? json(result) : json({error:'Satıcı provası hazırlanıyor.'},404);
      }
      if (role === 'funding' && request.method === 'GET' && url.pathname === '/api/rehearsal-config') {
        const {status,result} = await state.api('diagnostics');
        return json(result,status);
      }
      if (request.method === 'POST' && url.pathname === '/api/fund') {
        if (role !== 'funding') return json({error:'Fonlama daveti gerekiyor.'},403);
        const {status,result} = await state.api('fund',request.headers.get('payment-signature'));
        if (result.challenge) return json({error:'Test USDC ödemesi gerekli.'},402,{'payment-required':encodeHeader(result.challenge)});
        if (result.proof) return json(result.proof,200,{'payment-response':encodeHeader({
          success:true,transaction:result.proof.transaction,network:result.proof.network,payer:result.proof.payer
        })});
        if (result.pending) return json({status:'pending',...result},202,{'retry-after':'4'});
        return json(result,status);
      }
      if (request.method === 'GET' && url.pathname === '/api/order') {
        if (!canPurchase) return json({error:'Görev bulunamadı.'},404);
        const {status,result} = await state.api('order',{role,body:{taskId:url.searchParams.get('taskId')}});
        return json(result,status);
      }
      if (request.method === 'POST' && ['/api/purchase','/api/resume'].includes(url.pathname)) {
        if (!canPurchase) return json({error:'Bu oturumda ödeme yetkisi yok.'},403);
        const {status,result} = await state.api(url.pathname.slice(5),{role,body:await readBody(request)});
        return json(result,status);
      }
      return json({error:'Bulunamadı.'},404);
    } catch (error) {
      const status = error.status || (error instanceof RangeError || error instanceof TypeError ? 400 : 500);
      return json({error:status === 500 ? 'İşlem tamamlanamadı.' : error.message},status);
    }
  }
};
