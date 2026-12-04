import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zeroAddress } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { validateEsimOffer } from '@oldubitti/merchant/product';
import { createMerchantServer } from '@oldubitti/merchant';
import { createSettlementVerifier, createReleaseVerifier } from '@oldubitti/merchant/rpc';
import { createEngine } from '@oldubitti/engine';
import { hashTerms, normalizeRequirements } from '@oldubitti/protocol';
import { startChain } from './chain.mjs';
import { createSellerClient } from './seller-client.mjs';

const assets = fileURLToPath(new URL('../apps/buyer/out/',import.meta.url));
const scenarios = new Set(['normal','reject','lost-accept','unresolved','lost-delivery']);
const bad = (status, message) => Object.assign(Error(message), {status});
async function listen(server, port) {
  await new Promise((done, reject) => server.once('error',reject).listen(port,'127.0.0.1',done));
  return 'http://127.0.0.1:' + server.address().port;
}
async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw bad(415,'JSON required');
  let bytes = 0;
  const chunks = [];
  for await (const buf of req) {
    bytes += buf.length;
    if (bytes > 8192) throw bad(413,'Request too large');
    chunks.push(buf);
  }
  try { const body = JSON.parse(Buffer.concat(chunks)); if (body && typeof body === 'object' && !Array.isArray(body)) return body; }
  catch { /* Return a client error for invalid JSON. */ }
  throw bad(400,'Invalid JSON');
}

export async function startDemo({port = 0, taskSeconds = 180, reconcileMs = 2000} = {}) {
  const dir = await mkdtemp(join(tmpdir(),'oldubitti-trial-'));
  const chain = await startChain();
  const sessions = new Map(), servers = [], stores = [];
  let timer, inFlight;
  async function close() {
    clearInterval(timer);
    await inFlight;
    for (const server of servers) {
      if (server.listening) await new Promise(resolve => server.close(resolve));
    }
    for (const session of sessions.values()) session.engine?.close();
    await chain.close();
    await rm(dir, {recursive:true,force:true});
  }
  const verifier = {client:chain.client, isKnownVault: a => chain.known.has(a.toLowerCase())};
  try {
    for (const [i,id] of ['A','B'].entries()) {
      const privateKey = generatePrivateKey(), payout = chain.payouts[i];
      const bearerToken = randomBytes(32).toString('hex');
      const server = createMerchantServer({sellerId:id, network:'local-anvil', privateKey, payout, bearerToken,
        dbPath:join(dir,'store-' + id + '.sqlite'), verifySettlement:createSettlementVerifier(verifier),
        verifyRelease:createReleaseVerifier(verifier)});
      servers.push(server);
      stores.push({id,payout,bearerToken,signer:privateKeyToAccount(privateKey).address,url:await listen(server,0)});
    }
    function sellers(vaultAddress) { return stores.map(store => createSellerClient({...store,vaultAddress})); }
    async function prepare(session) {
      if (session.engine) return;
      if (!session.preparing) session.preparing = (async () => {
        const vault = await chain.prepare(stores);
        session.engine = createEngine({dbPath:join(dir,session.id + '.sqlite'),
          validateOffer:validateEsimOffer, sellers:sellers(vault.address), vault:chain.adapter(vault)});
        session.vault = vault;
      })().finally(() => { delete session.preparing; });
      await session.preparing;
    }
    async function balances(session) {
      return session.vault ? chain.balance(session.vault) : {free:0,reserved:0};
    }
    async function handle(req,res) {
      const host = '127.0.0.1:' + server.address().port;
      if (req.headers.host !== host) throw bad(403,'Open the local rehearsal URL');
      const url = new URL(req.url,'http://' + host);
      if (!url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET') throw bad(405,'Method not allowed');
        const slug = decodeURIComponent(url.pathname).replace(/\/$/,'');
        const filename = !slug ? '/index.html' : extname(slug) ? slug : slug + '.html';
        const path = resolve(assets,'.' + filename);
        if (!path.startsWith(resolve(assets) + sep)) throw bad(404,'Not found');
        const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.md':'text/markdown; charset=utf-8','.mjs':'text/javascript','.json':'application/json'};
        const bytes = await readFile(path).catch(() => { throw bad(404,'Run pnpm build to prepare the buyer interface'); });
        res.writeHead(200,{'content-type':types[extname(path)] || 'application/octet-stream','x-content-type-options':'nosniff'});
        return res.end(bytes);
      }
      if (!['GET','POST'].includes(req.method)) throw bad(405,'Method not allowed');
      const origin = req.headers.origin;
      if (origin && origin !== 'http://' + host) throw bad(403,'Different origin');
      const cookie = req.headers.cookie?.match(/(?:^|;\s*)oldubitti=([a-f0-9]{64})(?:;|$)/)?.[1];
      let session = sessions.get(cookie);
      if (!session) {
        if (req.method !== 'GET' || url.pathname !== '/api/session') throw bad(401,'Önce demo oturumunu açın.');
        const token = randomBytes(32).toString('hex');
        session = {id:randomUUID()};
        sessions.set(token,session);
        res.setHeader('set-cookie','oldubitti=' + token + '; HttpOnly; SameSite=Strict; Path=/');
      }
      const info = async () => ({ready:!!session.vault, ...await balances(session), vaultAddress:session.vault?.address,
        grantExpiry:session.vault?.expires,network:'local-anvil',stores:stores.map(({id,url}) => ({id,url}))});
      let answer;
      if (req.method === 'GET') {
        if (url.pathname === '/api/session') answer = await info();
        else if (url.pathname === '/api/order' && session.engine) {
          answer = session.engine.getOrder({buyerId:session.id,taskId:url.searchParams.get('taskId')});
          Object.assign(answer, await balances(session));
        } else throw bad(404,'Görev bulunamadı.');
      } else {
        const body = await readBody(req);
        if (url.pathname === '/api/prepare') { await prepare(session); answer = await info(); }
        else if (url.pathname === '/api/quotes') {
          const requirements = normalizeRequirements(body.requirements), termsHash = hashTerms(requirements);
          const taskId = '0x' + randomBytes(32).toString('hex');
          const quotes = await Promise.all(sellers(session.vault?.address || zeroAddress).map(async seller => {
            try {
              const quote = await seller.quote({taskId,termsHash,requirements});
              if (quote.available === false) return quote;
              const verdict = validateEsimOffer({requirements,quote,sellerId:seller.id});
              return verdict === true ? quote : {sellerId:seller.id,available:false,reason:verdict};
            }
            catch { return {sellerId:seller.id,unavailable:true}; }
          }));
          answer = {quotes};
        } else if (['/api/resume','/api/purchase'].includes(url.pathname)) {
          if (!session.engine) throw bad(409,'Önce test kasasını hazırla.');
          if (url.pathname === '/api/resume') answer = await session.engine.resume({buyerId:session.id,taskId:body.taskId});
          else {
            const {requestId,cap,scenario = 'normal'} = body;
            if (typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(requestId) || !scenarios.has(scenario) ||
                !Number.isSafeInteger(cap) || cap < 1 || cap > 10_000_000) throw bad(400,'İstek kimliği veya bütçe geçersiz.');
            const requirements = normalizeRequirements(body.requirements);
            const windowSeconds = Math.min(taskSeconds, requirements.maxDeliverySeconds ?? taskSeconds);
            const expiry = Math.min(session.vault.expires,Math.floor(Date.now()/1000) + windowSeconds);
            answer = await session.engine.fulfill({buyerId:session.id,requestId,cap,scenario,requirements,expiry});
          }
          Object.assign(answer, await balances(session));
        } else throw bad(404,'Unknown endpoint');
      }
      res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      res.end(JSON.stringify(answer));
    }
    const server = createServer((req,res) => {
      handle(req,res).catch(error => {
        const status = error.status || (error.message === 'task not found' ? 404 :
          error.message.includes('already used') ? 409 : error instanceof RangeError ? 400 : 500);
        res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
        res.end(JSON.stringify({error:status === 500 ? 'İşlem tamamlanamadı. Aynı görevi tekrar kontrol edin.' : error.message}));
      });
    });
    servers.unshift(server);
    const url = await listen(server,port);
    timer = setInterval(() => {
      if (inFlight) return;
      const active = [...sessions.values()].filter(s => s.engine);
      inFlight = Promise.allSettled(active.map(s => s.engine.reconcilePending(s.id)))
        .finally(() => { inFlight = undefined; });
    }, reconcileMs);
    timer.unref();
    return {url,stores:stores.map(({id,url,payout}) => ({id,url,payout})),chain,close};
  } catch (error) { await close(); throw error; }
}
