import { isAddress, keccak256, recoverMessageAddress, stringToHex } from 'viem';
import { hashTerms } from '@oldubitti/protocol';
import { client, vaultAbi } from './fuji.js';
import { validatePersonalVault } from './personal-vault.js';

const actions = new Set(['quote', 'reserve', 'status', 'deliver', 'expire']);
const hash = /^0x[0-9a-f]{64}$/i;
const same = (a,b) => a?.toLowerCase() === b?.toLowerCase();
const reject = (status, message) => { throw Object.assign(new Error(message),{status}); };

// The signature binds a private merchant operation to one origin, vault and payload.
export function agentMessage({owner,vault,seller,action,expires,body}) {
  return ['Oldubitti personal seller v1','https://oldubitti.solodot.io','43113',
    owner.toLowerCase(),vault.toLowerCase(),seller,action,String(expires),
    keccak256(stringToHex(JSON.stringify(body)))].join('\n');
}

export async function authorizeSeller(input, rpc = client, validateVault = validatePersonalVault) {
  const {owner,vault,seller,action,expires,body,signature} = input;
  if (!isAddress(owner) || !isAddress(vault) || !['A','B'].includes(seller) || !actions.has(action) ||
      !body || !hash.test(body.taskId) || !/^0x[0-9a-f]{130}$/i.test(signature) ||
      !Number.isSafeInteger(expires)) reject(400,'Invalid personal seller request.');
  const now = Math.floor(Date.now()/1000);
  if (expires <= now || expires > now+300) reject(401,'Sign a fresh request.');
  const signer = await recoverMessageAddress({message:agentMessage(input),signature})
    .catch(()=>reject(401,'Invalid agent signature.'));
  const blockNumber = await rpc.getBlockNumber();
  if (!await validateVault({owner,vault,blockNumber},rpc)) reject(403,'Unrecognized personal Fuji vault.');
  const read = (functionName,args) => rpc.readContract({address:vault,abi:vaultAbi,functionName,args,blockNumber});
  const [termsHash,grantId,cap,deadline,state] = await read('tasks',[body.taskId]);
  if (!grantId) reject(404,'Reserve a task in your vault first.');
  const [agent,,,grantExpiry,,,revoked] = await read('grants',[grantId]);
  if (!same(agent,signer)) reject(403,'Only the agent assigned to this task may access it.');
  if (action==='quote' || action==='reserve') {
    if (Number(state)!==1 || revoked || Number(grantExpiry)<=now || Number(deadline)<=now) reject(409,'This task is closed.');
    if (action==='quote' && !same(hashTerms(body.requirements),termsHash)) reject(400,'Requirements differ from the reserved task.');
    if (action==='reserve' && (!body.quote || !same(body.quote.termsHash,termsHash) ||
        !Number.isSafeInteger(body.quote.sellerNet) || !Number.isSafeInteger(body.quote.platformFee) ||
        BigInt(body.quote.sellerNet)+BigInt(body.quote.platformFee)>cap)) reject(400,'Offer exceeds or differs from the reserved task.');
  }
  if (action==='deliver' && Number(state)!==2) reject(409,'Settlement is required for delivery.');
  if (action==='expire' && Number(state)!==3) reject(409,'Release the task before expiring the hold.');
  return {termsHash,grantId,blockNumber};
}

export async function personalSeller(env,input) {
  const {termsHash,grantId,blockNumber} = await authorizeSeller(input);
  const {seller,action,body,vault} = input;
  const merchant = env.MERCHANTS.getByName('personal:'+vault.toLowerCase()+':'+seller);
  const key = await merchant.personalIdentity(seller);
  if (!key) reject(503,'Merchant unavailable.');
  const payout = await client.readContract({address:vault,abi:vaultAbi,functionName:'sellerPayouts',args:[grantId,key],blockNumber});
  if (!same(key,payout)) reject(403,'Seller is outside this grant.');
  // Construct the merchant input from the verified fields. Keep attempts stable across retries.
  const order = {taskId:body.taskId, vaultAddress:vault, termsHash, attemptId:'personal-v1', scenario:'normal'};
  if (action==='quote') order.requirements=body.requirements;
  if (action==='reserve') order.quote=body.quote;
  if (action==='deliver' || action==='expire') order.receipt={txHash:body.txHash};
  if (action==='deliver') order.orderId=body.orderId;
  return merchant.operatePersonal(seller,vault,'/'+action,order);
}
