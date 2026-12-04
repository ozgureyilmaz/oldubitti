import assert from 'node:assert/strict';
import {test} from 'node:test';
import {acknowledgePersonalFunding, fundPersonalVault} from '../apps/buyer/app/spending/fund.mjs';
import {usdc} from './fuji.js';
import {encodeHeader} from './x402.js';

const origin='https://oldubitti.solodot.io';
const owner='0x'+'ab'.repeat(20);
const vault='0x'+'12'.repeat(20);
const transaction='0x'+'98'.repeat(32);
const signature='0x'+'65'.repeat(65);

function setup(t,{tamper=false,chain='0xa869'}={}) {
  const saved=new Map(), fundings=new Map(), walletCalls=[], requests=[];
  const mockGlobal=(name,value)=>{
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
    t.after(()=>descriptor ? Object.defineProperty(globalThis,name,descriptor) : delete globalThis[name]);
  };
  mockGlobal('localStorage',{
    getItem:key=>saved.get(key) ?? null,
    setItem:(key,value)=>{saved.set(key,value);},
    removeItem:key=>saved.delete(key)
  });
  mockGlobal('navigator',{locks:{request:async(_,fn)=>fn()}});
  mockGlobal('location',{origin});
  mockGlobal('fetch',async(endpoint,options)=>{
    const request=JSON.parse(options.body);
    assert.equal(endpoint,'/api/personal/fund');
    requests.push(request.intentId);
    if (fundings.has(request.intentId)) {
      const proof=fundings.get(request.intentId);
      return Response.json(proof,{headers:{'payment-response':encodeHeader(proof)}});
    }
    if (options.headers['payment-signature']) {
      const payment=JSON.parse(Buffer.from(options.headers['payment-signature'],'base64'));
      assert.equal(payment.payload.authorization.nonce,request.intentId);
      assert.equal(payment.payload.authorization.value,request.amount);
      assert.equal(payment.payload.signature,signature);
      fundings.set(request.intentId,{success:true,transaction,network:'eip155:43113',
        payer:request.owner,payTo:request.vault,asset:usdc,amount:request.amount,intentId:request.intentId});
      throw Error('response lost during settlement');
    }
    const now=Math.floor(Date.now()/1000);
    const challenge={
      x402Version:2,resource:{url:origin+endpoint},
      accepts:[{scheme:'exact',network:'eip155:43113',amount:tamper?'1':request.amount,asset:usdc,payTo:request.vault,
        maxTimeoutSeconds:300,extra:{name:'USD Coin',version:'2',assetTransferMethod:'eip3009'}}]
    };
    const authorization={nonce:request.intentId,validAfter:String(now-45),validBefore:String(now+300)};
    return Response.json({authorization},{status:402,headers:{'payment-required':encodeHeader(challenge)}});
  });
  const provider={request:async({method,params})=>{
    walletCalls.push(method);
    if (method==='eth_chainId') return chain;
    if (method==='eth_accounts') return [owner];
    if (method==='eth_signTypedData_v4') {
      const typed=JSON.parse(params[1]);
      assert.equal(typed.domain.chainId,43113);
      assert.equal(typed.domain.verifyingContract,usdc);
      assert.equal(typed.primaryType,'TransferWithAuthorization');
      return signature;
    }
    throw Error('unexpected wallet method');
  }};
  return {run:()=>fundPersonalVault({provider,owner,vault,amount:7_500_000n}),fundings,walletCalls,requests,saved};
}

test('browser retries a lost response by the same intent and requires explicit acknowledgement before a new top-up',async t=>{
  const f=setup(t);
  await assert.rejects(f.run(),/response lost/);
  const first=await f.run();
  assert.equal(first.transaction,transaction);
  assert.equal((await f.run()).intentId,first.intentId);
  assert.equal(f.fundings.size,1);
  assert.deepEqual(new Set(f.requests),new Set([first.intentId]));
  assert.equal(f.walletCalls.filter(x=>x==='eth_signTypedData_v4').length,1);
  for(const value of f.saved.values()) assert.ok(!value.includes(signature));
  acknowledgePersonalFunding({owner,vault,transaction});
  await assert.rejects(f.run(),/response lost/);
  assert.equal(f.fundings.size,2);
});

test('browser refuses to sign a server challenge with a changed amount',async t=>{
  const f=setup(t,{tamper:true});
  await assert.rejects(f.run(),/does not match/);
  assert.equal(f.walletCalls.includes('eth_signTypedData_v4'),false);
});

test('browser rejects a wallet on another chain before requesting an intent',async t=>{
  const f=setup(t,{chain:'0xa86a'});
  await assert.rejects(f.run(),/Avalanche Fuji/);
  assert.deepEqual(f.requests,[]);
});
