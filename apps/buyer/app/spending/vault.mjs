import {
  createPublicClient, encodeAbiParameters, encodeDeployData, getAddress, http,
  isAddress, keccak256, numberToHex, padHex, stringToHex, zeroAddress,
} from 'viem';
import { avalancheFuji } from 'viem/chains';
import build from './vault-build.json' with { type:'json' };

export const FUJI_ID = 43113;
export const FUJI_HEX = '0xa869';
export const RPC_URL = 'https://api.avax-test.network/ext/bc/C/rpc';
export const USDC = '0x5425890298aed601595a70AB815c96711a31Bc65';
export const PLATFORM = '0xb79B18be289A8B511Dc00b2eCd07BFB128CEE052';
export const DEMO_VAULT = '0x683E7e563e516F28dAD42d4929C89e11E32f4a75';
export const SELLERS = [
  { id:'A', label:'Hızlı Hat', signer:'0xEC75cc913ADa6F0693a59AE226d9558e495f2F8A', payout:'0xEC75cc913ADa6F0693a59AE226d9558e495f2F8A' },
  { id:'B', label:'Ekonomik Hat', signer:'0xcA8D4145c9332b7BFe5A05530f8e80CDec7eFe17', payout:'0xcA8D4145c9332b7BFe5A05530f8e80CDec7eFe17' },
];
export const EXPLORER = 'https://testnet.snowtrace.io';
export const vaultAbi = build.abi;
export const client = createPublicClient({
  chain:avalancheFuji, transport:http(RPC_URL,{timeout:8000,retryCount:0})
});
export const same = (a,b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
export const txHashPattern = /^0x[a-f0-9]{64}$/i;
const name = 'OldubittiVault', version = '1';
const hashText = text => keccak256(stringToHex(text));
const hashedName = hashText(name), hashedVersion = hashText(version);
const domainType = hashText('EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)');
const domainAbi = ['bytes32','bytes32','bytes32','uint256','address'].map(type=>({type}));

export function address(value,label = 'address') {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!isAddress(raw,{strict:true}) || same(raw,zeroAddress)) throw Error('enter a valid '+label+'.');
  return getAddress(raw);
}

export function parseUsdc(value) {
  const match = /^([0-9]{1,24})(?:\.([0-9]{1,6}))?$/.exec(String(value).trim());
  if (!match) throw Error('enter a test usdc amount with up to six decimal places.');
  const amount = BigInt(match[1])*1_000_000n + BigInt((match[2] ?? '').padEnd(6,'0'));
  if (amount===0n) throw Error('the amount must be greater than zero.');
  return amount;
}

function shortString(value) {
  return padHex(stringToHex(value),{size:31,dir:'right'}) + numberToHex(value.length,{size:1}).slice(2);
}

/** Reconstruct the exact compiled runtime, including OpenZeppelin's cached EIP-712 domain. */
export function expectedVaultCode(vault,owner) {
  const word = value => padHex(value,{size:32});
  const values = {
    token:word(USDC), owner:word(owner), platform:word(PLATFORM),
    _cachedThis:word(vault), _cachedChainId:numberToHex(FUJI_ID,{size:32}),
    _cachedDomainSeparator:keccak256(encodeAbiParameters(domainAbi,[domainType,hashedName,hashedVersion,BigInt(FUJI_ID),vault])),
    _hashedName:hashedName, _hashedVersion:hashedVersion,
    _name:shortString(name), _version:shortString(version),
  };
  const replacements = Object.entries(build.immutables).flatMap(([name,refs]) =>
    refs.map(({start,length})=>({start:2+start*2,length:length*2,value:values[name].slice(2)})));
  let runtime=build.runtime;
  for (const {start,length,value} of replacements) runtime=runtime.slice(0,start)+value+runtime.slice(start+length);
  return runtime;
}

export function deploymentData(owner) {
  return encodeDeployData({abi:vaultAbi,bytecode:build.bytecode,args:[USDC,owner,PLATFORM]});
}

export async function readPersonalVault(vault,owner,rpc=client) {
  const normalized = address(vault,'vault address');
  if (same(normalized,DEMO_VAULT)) throw Error('this address belongs to the shared demo. create or import your own vault.');
  const [chain,block] = await Promise.all([rpc.getChainId(),rpc.getBlock()]);
  if (chain!==FUJI_ID) throw Error('the configured rpc did not return avalanche fuji.');
  const blockNumber = block.number;
  const code=await rpc.getCode({address:normalized,blockNumber});
  if (!same(code,expectedVaultCode(normalized,owner))) throw Error('this vault does not match the published build, your wallet owner, or the configured token and platform.');
  const read = (functionName,args) => rpc.readContract({address:normalized,abi:vaultAbi,functionName,args,blockNumber});
  const [vaultOwner,token,platform,free,reserved,grantId] = await Promise.all(
    ['owner','token','platform','availableBalance','totalReserved','currentGrantId'].map(name=>read(name))
  );
  if (!same(vaultOwner,owner) || !same(token,USDC) || !same(platform,PLATFORM)) throw Error('the vault owner, token or platform differs from this setup.');
  let grant;
  if (grantId>0n) {
    const [[agent,cap,total,expiry,held,spent,revoked],...payouts] = await Promise.all([
      read('grants',[grantId]), ...SELLERS.map(seller=>read('sellerPayouts',[grantId,seller.signer]))
    ]);
    grant = {id:grantId,agent,cap,total,expiry,held,spent,revoked,payouts,active:!revoked && block.timestamp<expiry};
  }
  return {address:normalized,owner:vaultOwner,token,platform,free,reserved,grant};
}

export async function walletContext(provider) {
  const [chain,accounts]=await Promise.all([
    provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})
  ]);
  return {chain:Number(BigInt(chain)),owner:accounts[0] ? address(accounts[0],'wallet account') : null};
}

export async function requireWallet(provider,owner) {
  const current=await walletContext(provider);
  if (current.chain!==FUJI_ID || !same(current.owner,owner)) throw Error('select the original wallet account on avalanche fuji.');
}

export async function switchToFuji(provider) {
  try {
    await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:FUJI_HEX}]});
  } catch(error) {
    if (Number(error?.code)!==4902 && Number(error?.data?.originalError?.code)!==4902) throw error;
    await provider.request({method:'wallet_addEthereumChain',params:[{
      chainId:FUJI_HEX,chainName:'Avalanche Fuji C-Chain',
      nativeCurrency:{name:'Avalanche',symbol:'AVAX',decimals:18},
      rpcUrls:[RPC_URL],blockExplorerUrls:[EXPLORER]
    }]});
    if ((await walletContext(provider)).chain!==FUJI_ID)
      await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:FUJI_HEX}]});
  }
  if ((await walletContext(provider)).chain!==FUJI_ID) throw Error('avalanche fuji is required.');
}

export async function verifyReceipt(pending,hash,rpc=client) {
  if (!txHashPattern.test(hash ?? '')) throw Error('enter the transaction hash from your wallet.');
  const tx=await rpc.getTransaction({hash});
  const toMatches=pending.to ? same(tx.to,pending.to) : tx.to===null;
  if (!same(tx.from,pending.owner) || !toMatches || tx.value!==0n ||
      tx.nonce!==pending.nonce || !same(keccak256(tx.input),pending.digest))
    throw Error('this transaction does not match the pending request.');
  return rpc.getTransactionReceipt({hash});
}

export async function releaseInfo(snapshot,taskId,rpc=client) {
  if (!txHashPattern.test(taskId?.trim() ?? '')) throw Error('enter the 32-byte task id.');
  const id=taskId.trim();
  if (same(id,'0x'+'00'.repeat(32))) throw Error('enter a nonzero task id.');
  const block=await rpc.getBlock();
  const read = (functionName,args) => rpc.readContract({
    address:snapshot.address,abi:vaultAbi,functionName,args,blockNumber:block.number
  });
  const [,grantId,cap,expiry,state]=await read('tasks',[id]);
  if (Number(state)!==1) throw Error('this task does not have an open reservation.');
  const [,,,grantExpiry,,,revoked]=await read('grants',[grantId]);
  return {id,cap,expiry,eligible:revoked || block.timestamp>=expiry || block.timestamp>=grantExpiry};
}
