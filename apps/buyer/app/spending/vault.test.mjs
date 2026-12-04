import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createWalletClient, encodeFunctionData, http, keccak256 } from 'viem';
import { avalancheFuji } from 'viem/chains';
import { startChain } from '../../../../demo/chain.mjs';
import {
  DEMO_VAULT,FUJI_ID,PLATFORM,SELLERS,USDC,deploymentData,expectedVaultCode,
  parseUsdc,readPersonalVault,releaseInfo,requireWallet,switchToFuji,vaultAbi,verifyReceipt,
} from './vault.mjs';

test('amounts preserve micro-USDC precision and reject malformed input',()=>{
  assert.equal(parseUsdc('10.000001'),10000001n);
  for (const amount of ['0','1e3','-1','0.0000001','Infinity','']) assert.throws(()=>parseUsdc(amount));
});

test('wallet network setup switches Fuji and guards account and chain changes',async()=>{
  const types=[];
  let current='0x1';
  const provider={request:async({method,params})=>{
    types.push(method);
    if(method==='eth_chainId') return current;
    if(method==='eth_accounts') return [PLATFORM];
    if(method==='wallet_addEthereumChain') {
      assert.equal(params[0].chainId,'0xa869');
      current='0xa869';
      return;
    }
    throw Object.assign(Error('unknown chain'),{code:4902});
  }};
  await assert.rejects(()=>requireWallet(provider,PLATFORM),/original wallet account/);
  await switchToFuji(provider);
  await requireWallet(provider,PLATFORM);
  await assert.rejects(()=>requireWallet(provider,DEMO_VAULT),/original wallet account/);
  assert.ok(types.includes('wallet_addEthereumChain'));
});

test('personal vault bytecode, ownership and transaction lifecycle on a local Fuji-ID node',async t=>{
  const chain=await startChain();
  t.after(()=>chain.close());
  const rpc=chain.client;
  assert.equal(await rpc.getChainId(),FUJI_ID);
  const wallet=createWalletClient({chain:avalancheFuji,transport:http(rpc.transport.url)});
  const [owner,agent]=await wallet.getAddresses();
  const token=JSON.parse(await readFile(new URL('../../../../contracts/out/OldubittiVault.t.sol/TestToken.json',import.meta.url)));
  await rpc.request({method:'anvil_setCode',params:[USDC,token.deployedBytecode.object]});
  const deployData=deploymentData(owner);
  const nonce=await rpc.getTransactionCount({address:owner});
  const hash=await wallet.sendTransaction({account:owner,data:deployData});
  const mined=await rpc.waitForTransactionReceipt({hash});
  const vault=mined.contractAddress;
  assert.ok(vault);
  await assert.rejects(()=>verifyReceipt({owner,to:null,nonce,digest:'0x'+'11'.repeat(32)},hash,rpc),/does not match/);
  assert.equal((await verifyReceipt({owner,to:null,nonce,digest:keccak256(deployData)},hash,rpc)).contractAddress,vault);
  assert.equal((await rpc.getCode({address:vault})).toLowerCase(),expectedVaultCode(vault,owner).toLowerCase());
  await assert.rejects(()=>readPersonalVault(DEMO_VAULT,owner,rpc),/shared demo/);
  await assert.rejects(()=>readPersonalVault(vault,agent,rpc),/published build/);
  const initial=await readPersonalVault(vault,owner,rpc);
  assert.equal(initial.free,0n);
  assert.equal(initial.platform,PLATFORM);

  async function write(account,functionName,args,contract=vault,abi=vaultAbi) {
    const data=encodeFunctionData({abi,functionName,args});
    await rpc.call({account,to:contract,data});
    const hash=await wallet.sendTransaction({account,to:contract,data});
    const receipt=await rpc.waitForTransactionReceipt({hash});
    assert.equal(receipt.status,'success');
  }
  await write(owner,'mint',[vault,20_000_000n],USDC,token.abi);
  const now=(await rpc.getBlock()).timestamp;
  const [seller]=SELLERS;
  await write(owner,'createGrant',[agent,10_000_000n,20_000_000n,now+3600n,[seller.signer],[seller.payout]]);
  const task='0x'+'ab'.repeat(32);
  await write(agent,'reserveTask',[task,'0x'+'cd'.repeat(32),8_000_000n,now+1800n]);
  const active=await readPersonalVault(vault,owner,rpc);
  assert.equal(active.free,12_000_000n);
  assert.equal(active.reserved,8_000_000n);
  assert.equal(active.grant.payouts[0],seller.payout);
  assert.equal((await releaseInfo(active,task,rpc)).eligible,false);
  await write(owner,'revokeGrant',[]);
  assert.equal((await releaseInfo(active,task,rpc)).eligible,true);
  await write(owner,'releaseTask',[task]);
  await write(owner,'withdraw',[owner,20_000_000n]);
  const closed=await readPersonalVault(vault,owner,rpc);
  assert.equal(closed.free,0n);
  assert.equal(closed.reserved,0n);
  assert.equal(closed.grant.revoked,true);
});
