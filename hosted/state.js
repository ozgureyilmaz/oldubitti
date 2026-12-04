import { DurableObject } from 'cloudflare:workers';
import { privateKeyToAccount } from 'viem/accounts';
import { normalizeRequirements } from '@oldubitti/protocol';
import { validateEsimOffer } from '@oldubitti/merchant/product';
import { createSettlementVerifier, createReleaseVerifier } from '@oldubitti/merchant/rpc';
import { createMerchantCore } from '../packages/merchant/core.js';
import { createEngineCore } from '../packages/engine/src/core.js';
import { createSellerClient } from '../demo/seller-client.mjs';
import { client, readVault, vaultAddress, vaultStatus } from './fuji.js';
import { createFunding, equalAddress, hashPattern } from './x402.js';
import { createVaultAdapter } from './vault-adapter.js';
import { durableSql } from './sqlite.js';

const maxCap = 10_000_000;
const scenarios = new Set(['normal','reject','lost-accept','unresolved','lost-delivery']);
const fail = (status,message) => Object.assign(new Error(message),{status});
const signerFor = (env,id) => env['SELLER_'+id+'_KEY'] ? privateKeyToAccount(env['SELLER_'+id+'_KEY']) : null;
const trusted = {client,isKnownVault:address => equalAddress(vaultAddress,address)};

export class DemoMerchant extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.db = durableSql(ctx.storage.sql);
  }

  merchant(id, trustedVault = vaultAddress) {
    if (!['A','B'].includes(id)) throw fail(404,'Satıcı bulunamadı.');
    const account = signerFor(this.env,id);
    if (!account) return null;
    const verifier = equalAddress(trustedVault,vaultAddress) ? trusted : {client,isKnownVault:address => equalAddress(address,trustedVault)};
    if (!this.core) this.core = createMerchantCore({
      sellerId:id, privateKey:this.env['SELLER_'+id+'_KEY'], payout:account.address,
      db:this.db, verifySettlement:createSettlementVerifier(verifier), verifyRelease:createReleaseVerifier(verifier)
    });
    return this.core;
  }

  async operate(id,path,body) {
    const merchant = this.merchant(id);
    if (!merchant || !equalAddress(body?.vaultAddress,vaultAddress)) return {status:404};
    try { return {status:200, body:await merchant.handle(path,body)}; }
    catch (error) { return {status:error.status || 500}; }
  }

  personalIdentity(id) {
    return signerFor(this.env,id)?.address;
  }

  async operatePersonal(id, trustedVault, path, body) {
    // This RPC is called only after authorizeSeller; personal merchant objects are keyed by vault and seller.
    if (equalAddress(trustedVault,vaultAddress) || !equalAddress(body.vaultAddress,trustedVault)) return {status:403};
    const merchant = this.merchant(id,trustedVault);
    if (!merchant) return {status:404};
    try { return {status:200,body:await merchant.handle(path,body)}; }
    catch (error) { return {status:error.status || 500}; }
  }

  stats(id) {
    return this.merchant(id)?.stats() ?? null;
  }
}

export class VaultDemo extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.db = durableSql(ctx.storage.sql);
    this.db.exec(`CREATE TABLE IF NOT EXISTS scopes (buyer TEXT PRIMARY KEY, request TEXT NOT NULL UNIQUE ON CONFLICT ABORT);`);
    this.agent = env.AGENT_KEY ? privateKeyToAccount(env.AGENT_KEY) : null;
    this.funding = createFunding(ctx.storage);
    this.sellers = ['A','B'].flatMap(id => {
      const account = signerFor(env,id);
      if (!account) return [];
      const merchant = env.MERCHANTS.getByName(id);
      return [createSellerClient({
        id, vaultAddress, url:'https://merchant.internal', signer:account.address,payout:account.address,
        bearerToken:'internal-service', fetcher:async (url,init) => {
          const {status,body} = await merchant.operate(id,url.pathname,JSON.parse(init.body));
          return Response.json(body ?? {},{status});
        }
      })];
    });
    const vault = createVaultAdapter(this.db,this.agent);
    if (vault && this.sellers.length === 2) {
      this.engine = createEngineCore({db:this.db,sellers:this.sellers,vault,validateOffer:validateEsimOffer});
      // A Durable Object has exclusive use of its SQLite database. A new instance owns recovery.
      this.db.exec('UPDATE tasks SET owner=NULL, owner_pid=NULL WHERE owner IS NOT NULL');
    }
  }

  async balances() {
    const state = await vaultStatus();
    return {free:state.free, reserved:state.reserved};
  }

  async checkout() {
    if (!this.engine) return {ready:false};
    const funded = await this.ctx.storage.get('funding-v1');
    if (!funded?.receipt) return {ready:false, reason:'x402_funding_required'};
    const grantId = await readVault('currentGrantId');
    if (!grantId) return {ready:false, reason:'grant_required'};
    const [agent,perCap,totalCap,expiry,, ,revoked] = await readVault('grants',[grantId]);
    const now = Math.floor(Date.now()/1000);
    if (!equalAddress(agent,this.agent.address) || revoked || Number(expiry) <= now
        || perCap !== BigInt(maxCap) || totalCap !== 20_000_000n) return {ready:false, reason:'matching_grant_required'};
    const payouts = await Promise.all(['A','B'].map(async id => {
      const signer = signerFor(this.env,id).address;
      return equalAddress(signer,await readVault('sellerPayouts',[grantId, signer]));
    }));
    if (!payouts.every(Boolean) || grantId !== await readVault('currentGrantId')) return {ready:false, reason:'matching_grant_required'};
    if (await client.getBalance({address:this.agent.address}) === 0n) return {ready:false, reason:'agent_gas_required'};
    return {ready:true, grantExpiry:Number(expiry)};
  }

  async diagnostics() {
    const addresses = Object.fromEntries(['A','B'].map(id => [id,signerFor(this.env,id)?.address]));
    const gas = this.agent ? await client.getBalance({address:this.agent.address}) : 0n;
    return {agent:this.agent?.address,sellers:addresses,gasWei:String(gas),...await this.checkout()};
  }

  async fund(signature) {
    return this.funding(signature);
  }

  async api(operation, payload) {
    try {
      const result = operation === 'checkout' ? await this.checkout()
        : operation === 'diagnostics' ? await this.diagnostics()
        : operation === 'fund' ? await this.fund(payload)
        : await this.order({...payload,operation});
      return {status:200, result};
    } catch (error) {
      const status = error.status || (error.message === 'task not found' ? 404 :
        error.message.includes('already used') ? 409 : error instanceof RangeError ? 400 : 503);
      if (operation === 'fund' && !error.status) console.warn('x402 funding RPC or storage failure', error.name, error.code);
      return {status, result:{error:status === 503 && !error.status ? 'Ağ durumu bekleniyor. Aynı isteği yeniden kontrol edin.' : error.message}};
    }
  }

  async sellerStats(id) {
    return this.env.MERCHANTS.getByName(id).stats(id);
  }

  async setAlarm() {
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now()+4000);
  }

  async order({role,operation,body}) {
    if (!this.engine) throw fail(409,'Canlı prova hazırlanıyor.');
    if (operation === 'purchase') {
      const {requestId,cap,scenario='normal'} = body;
      if (typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(requestId)
          || !Number.isSafeInteger(cap) || cap < 1 || cap > maxCap || !scenarios.has(scenario)) throw fail(400,'İstek veya bütçe geçersiz.');
      if (scenario !== 'normal' && role !== 'presenter') throw fail(403,'Bu senaryo sunucu oturumuna ayrılmıştır.');
      const requirements = normalizeRequirements(body.requirements);
      let current;
      try { current = this.engine.getTask({buyerId:role,requestId}); } catch {}
      const ready = current ? null : await this.checkout();
      if (!current && !ready.ready) throw fail(409,'Kasa fonlama ve harcama onayı bekliyor.');
      const linked = this.db.prepare('SELECT request FROM scopes WHERE buyer=?');
      this.db.prepare('INSERT OR IGNORE INTO scopes(buyer,request) VALUES(?,?)').run(role,role+':'+requestId);
      if (linked.get(role)?.request !== role+':'+requestId) throw fail(409,'Bu prova oturumunda bir satın alma görevi kullanılabilir.');
      const expiry = current ? 0 : Math.min(ready.grantExpiry,Math.floor(Date.now()/1000)
        + Math.min(180,requirements.maxDeliverySeconds ?? 180));
      await this.setAlarm();
      const result = await this.engine.fulfill({buyerId:role,requestId,requirements,cap,scenario,expiry});
      return {...result,...await this.balances()};
    }
    if (!hashPattern.test(body.taskId ?? '')) throw fail(404,'Görev bulunamadı.');
    if (!['order','resume'].includes(operation)) throw fail(404,'Görev bulunamadı.');
    const key = {buyerId:role,taskId:body.taskId};
    const order = this.engine.getOrder(key);
    if (operation === 'order') return {...order,...await this.balances()};
    await this.setAlarm();
    return {...await this.engine.resume(key), ...await this.balances()};
  }

  async alarm() {
    if (!this.engine) return;
    const hasPending = () => this.db.prepare(`SELECT DISTINCT buyer_id FROM tasks
      WHERE json_extract(state_json,'$.status') NOT IN ('delivered','rejected','expired')
      OR json_extract(state_json,'$.releaseNotification.status')='pending'`).all();
    const pending = hasPending();
    if (pending.length) await this.ctx.storage.setAlarm(Date.now()+8000);
    for (const row of pending) await this.engine.reconcilePending(row.buyer_id);
    if (!hasPending().length) await this.ctx.storage.deleteAlarm();
  }
}
