import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {privateKeyToAccount} from 'viem/accounts';
import {expectedVaultCode, PLATFORM} from '../apps/buyer/app/spending/vault.mjs';
import {usdc,vaultAddress} from './fuji.js';
import {createPersonalFunding,personalFundingInput} from './personal-funding.js';
import {validatePersonalVault} from './personal-vault.js';
import {encodeHeader,validatePayment} from './x402.js';

const origin = 'https://oldubitti.solodot.io';
const account = privateKeyToAccount('0x'+'12'.repeat(32));
const owner = account.address;
const vault = '0x'+'ab'.repeat(20);
const intentId = '0x'+'34'.repeat(32);
const input = personalFundingInput({owner,vault,amount:'7500000',intentId});
const transaction = '0x'+'aa'.repeat(32);

function fixture() {
  let timestamp = 1_800_000_000n, stored, consumed = false;
  const calls = [];
  const store = {get:async()=>structuredClone(stored),put:async(_,value)=>{stored=structuredClone(value);}};
  const ops = {
    block:async()=>({timestamp,number:100n}),
    vault:async()=>true,
    token:async fn=>({name:'USD Coin',version:'2',decimals:6,balanceOf:100_000_000n,authorizationState:consumed})[fn],
    signature:validatePayment,
    facilitator:async (path,payment)=>{
      calls.push([path,payment.payload.authorization.nonce]);
      return path === '/verify' ? {isValid:true,payer:owner} : {success:true,transaction,network:'eip155:43113'};
    },
    recover:async row=>consumed && row.txHash ? {
      success:true,transaction:row.txHash,payer:owner,payTo:input.vault,asset:usdc,network:'eip155:43113',amount:input.amount
    } : null
  };
  return {
    store,ops,calls,get stored(){return stored;},
    finish:()=>{consumed=true;}, setTimestamp:value=>{timestamp=BigInt(value);}
  };
}

async function sign(challenge,authorization,change={}) {
  const message = {from:owner,to:input.vault,value:input.amount,...authorization,...change};
  const signature = await account.signTypedData({
    domain:{chainId:43113,verifyingContract:usdc,name:'USD Coin',version:'2'},
    types:{TransferWithAuthorization:[
      ['from','address'],['to','address'],['value','uint256'],['validAfter','uint256'],
      ['validBefore','uint256'],['nonce','bytes32']
    ].map(([name,type])=>({name,type}))},
    primaryType:'TransferWithAuthorization',message:{...message,value:BigInt(message.value),validAfter:BigInt(message.validAfter),validBefore:BigInt(message.validBefore)}
  });
  return encodeHeader({x402Version:2,resource:challenge.resource,accepted:challenge.accepts[0],payload:{authorization:message,signature}});
}

test('accepts only Fuji runtime with the exact canonical immutable values and personal owner', async () => {
  const code = expectedVaultCode(input.vault,owner);
  let view = {owner,token:usdc,platform:PLATFORM};
  const rpc = {getChainId:async()=>43113,getCode:async()=>code,readContract:async({functionName})=>view[functionName]};
  assert.equal(await validatePersonalVault(input,rpc),true);
  assert.equal(await validatePersonalVault({...input,vault:vaultAddress},rpc),false);
  assert.equal(await validatePersonalVault(input,{...rpc,getChainId:async()=>43114}),false);
  assert.equal(await validatePersonalVault(input,{...rpc,getCode:async()=>code.replace(/.$/,'0')}),false);
  assert.equal(await validatePersonalVault(input,{...rpc,getCode:async()=>expectedVaultCode(input.vault,PLATFORM)}),false);
  view = {...view,platform:owner};
  assert.equal(await validatePersonalVault(input,rpc),false);
  assert.throws(()=>personalFundingInput({...input,vault:vaultAddress}),{status:400});
});

test('one persisted signed intent reconciles after restart and supports independent later top-ups', async () => {
  const f=fixture(), fund=createPersonalFunding(f.store,f.ops);
  const first=await fund(input,origin);
  assert.equal(first.challenge.accepts[0].amount,input.amount);
  const header=await sign(first.challenge,first.authorization);
  assert.deepEqual(await fund(input,origin,header),{pending:true});
  assert.ok(f.stored.payment);
  const resumed=createPersonalFunding(f.store,f.ops);
  f.finish();
  const result=await resumed(input,origin);
  assert.equal(result.proof.transaction,transaction);
  assert.equal(result.proof.intentId,intentId);
  assert.equal(f.stored.payment,undefined);
  assert.deepEqual(await resumed(input,origin,header),result);
  assert.deepEqual(f.calls,[['/verify',intentId],['/settle',intentId]]);

  const another=fixture();
  const next={...input,amount:'3000000',intentId:'0x'+createHash('sha256').update('another intent').digest('hex')};
  const second=await createPersonalFunding(another.store,another.ops)(next,origin);
  assert.equal(second.challenge.accepts[0].amount,'3000000');
  assert.equal(second.authorization.nonce,next.intentId);
});

test('rejects an authorization that changes the exact intent and expires unused signatures safely', async () => {
  const f=fixture(), fund=createPersonalFunding(f.store,f.ops);
  const first=await fund(input,origin);
  const bad=await sign(first.challenge,first.authorization,{nonce:'0x'+'56'.repeat(32)});
  await assert.rejects(fund(input,origin,bad),{status:400});
  await assert.rejects(fund({...input,amount:'8000000'},origin),{status:409});
  const header=await sign(first.challenge,first.authorization);
  assert.deepEqual(await fund(input,origin,header),{pending:true});
  f.setTimestamp(first.authorization.validBefore);
  assert.deepEqual(await fund(input,origin),{expired:true});
  assert.equal(f.stored.payment,undefined);
  assert.deepEqual(await fund(input,origin,header),{expired:true});
  assert.equal(f.calls.length,2);
});

test('an ambiguous settlement keeps its original nonce and can be reconciled without a second wallet signature', async () => {
  const f=fixture();
  let canRecover=false;
  f.ops.recover=async (row,opts)=>{
    assert.equal(opts.requireExactBlockDelta,false);
    return canRecover ? {success:true,transaction,receiptProvesTransfer:true} : null;
  };
  f.ops.facilitator=async (path,payment)=>{
    f.calls.push([path,payment.payload.authorization.nonce]);
    if (path==='/verify') return {isValid:true,payer:owner};
    throw Error('settlement response lost');
  };
  const fund=createPersonalFunding(f.store,f.ops);
  const challenge=await fund(input,origin);
  const header=await sign(challenge.challenge,challenge.authorization);
  assert.deepEqual(await fund(input,origin,header),{pending:true});
  f.finish();
  f.setTimestamp(challenge.authorization.validBefore);
  assert.deepEqual(await fund(input,origin),{pending:true});
  canRecover=true;
  assert.equal((await fund(input,origin)).proof.transaction,transaction);
  assert.deepEqual(f.calls,[['/verify',intentId],['/settle',intentId]]);
});
