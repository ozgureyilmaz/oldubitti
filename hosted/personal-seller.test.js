import test from 'node:test';
import assert from 'node:assert/strict';
import {privateKeyToAccount,generatePrivateKey} from 'viem/accounts';
import {hashTerms} from '@oldubitti/protocol';
import {agentMessage,authorizeSeller} from './personal-seller.js';

const account = () => privateKeyToAccount(generatePrivateKey());
const agent=account(), owner=account().address, vault=account().address;
const requirements={category:'esim',description:'eSIM mobile data',constraints:{country:'DE',dataGB:5,days:7}};
const termsHash=hashTerms(requirements), max=10_000_000n;
const now=()=>Math.floor(Date.now()/1000);

function fixture({state=1,revoked=false,expiry=now()+600}={}) {
  return { getBlockNumber:async()=>24n, readContract:async({address,functionName,blockNumber})=>{
    assert.equal(address,vault); assert.equal(blockNumber,24n);
    if(functionName==='tasks') return [termsHash,1n,max,BigInt(expiry),state];
    if(functionName==='grants') return [agent.address,max,20_000_000n,BigInt(expiry),0n,0n,revoked];
    throw Error(functionName);
  }};
}
async function sign(action,fields={},signer=agent) {
  const input={owner,vault,seller:'A',action,expires:now()+100,body:{taskId:'0x'+'aa'.repeat(32),...fields}};
  return {...input,signature:await signer.signMessage({message:agentMessage(input)})};
}
const validVault=async()=>true;
test('personal agent quote binds the wallet, exact reserved terms, seller and operation',async()=>{
  const req=await sign('quote',{requirements});
  assert.equal((await authorizeSeller(req,fixture(),validVault)).grantId,1n);
  for(const bad of [{...req,seller:'B'},{...req,action:'status'},await sign('quote',{requirements:{...requirements,description:'different product'}}),await sign('quote',{requirements},account())]){
    await assert.rejects(authorizeSeller(bad,fixture(),validVault));
  }
  await assert.rejects(authorizeSeller(req,fixture(),async()=>false),{status:403});
});
test('only a live grant creates reservations; the original agent can recover a paid order after revocation',async()=>{
  const req=await sign('reserve',{quote:{termsHash,sellerNet:9_000_000,platformFee:500_000}});
  await authorizeSeller(req,fixture(),validVault);
  await assert.rejects(authorizeSeller(req,fixture({revoked:true}),validVault),{status:409});
  await assert.rejects(authorizeSeller(req,fixture({expiry:now()-1}),validVault),{status:409});
  await assert.rejects(authorizeSeller(await sign('reserve',{quote:{termsHash,sellerNet:10_000_000,platformFee:1}}),fixture(),validVault),{status:400});
  const delivered=await sign('deliver',{orderId:'example',txHash:'0x'+'01'.repeat(32)});
  await assert.rejects(authorizeSeller(delivered,fixture(),validVault),{status:409});
  await authorizeSeller(delivered,fixture({state:2,revoked:true}),validVault);
});
