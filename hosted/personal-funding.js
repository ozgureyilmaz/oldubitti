import { getAddress, isAddress, zeroAddress } from 'viem';
import { client, network, readUsdc, usdc, vaultAddress } from './fuji.js';
import { equalAddress, facilitatorCall, hashPattern, recover, validatePayment } from './x402.js';
import { validatePersonalVault } from './personal-vault.js';

export const personalFundPath = '/api/personal/fund';
const timeoutSeconds = 300;
const rowKey = 'payment-intent';
const fail = (status,message) => Object.assign(Error(message),{status});

export function personalFundingInput(body) {
  const {owner,vault,amount,intentId} = body;
  if (!isAddress(owner ?? '') || !isAddress(vault ?? '') ||
      [owner,vault].some(value=>equalAddress(value,zeroAddress)) ||
      typeof amount !== 'string' || !/^[1-9]\d{0,29}$/.test(amount) ||
      typeof intentId !== 'string' || !hashPattern.test(intentId) || /^0x0{64}$/i.test(intentId)) {
    throw fail(400,'A Fuji owner, personal vault, amount and payment intent are required.');
  }
  if (equalAddress(vault,vaultAddress)) throw fail(400,'Use a personal vault address.');
  return {owner:getAddress(owner), vault:getAddress(vault), amount, intentId:intentId.toLowerCase()};
}

function challengeFor({vault,amount}, origin) {
  return {
    x402Version:2,
    resource:{url:origin+personalFundPath, description:'Fund this personal test-USDC vault on Avalanche Fuji', mimeType:'application/json'},
    accepts:[{
      scheme:'exact', network, amount, asset:usdc, payTo:vault, maxTimeoutSeconds:timeoutSeconds,
      extra:{name:'USD Coin',version:'2',assetTransferMethod:'eip3009'}
    }]
  };
}

const defaults = {
  block:()=>client.getBlock(), vault:validatePersonalVault, token:readUsdc,
  signature:validatePayment, facilitator:facilitatorCall, recover
};

export function createPersonalFunding(store, ops = defaults) {
  let active = false;
  async function process(input, origin, header) {
    let row = await store.get(rowKey);
    if (row && (!equalAddress(row.input.owner,input.owner) || !equalAddress(row.input.vault,input.vault) ||
        row.input.amount !== input.amount || row.input.intentId !== input.intentId || row.origin !== origin)) {
      throw fail(409,'This payment intent is bound to different details.');
    }
    if (row?.proof) return {proof:row.proof};
    if (row?.expired) return {expired:true};

    const remember = async entry => {
      await store.put(rowKey,entry);
      return entry;
    };
    const finish = async (proof, expired = false) => {
      // Drop the signature as soon as reconciliation establishes a final result.
      if (proof) proof = {...proof,intentId:input.intentId};
      await remember({input,origin,...(proof ? {proof} : {expired})});
      return proof ? {proof} : {expired:true};
    };
    if (row?.payment) {
      const proof = await ops.recover(row,{requireExactBlockDelta:false});
      if (proof) return finish(proof);
    }
    const block = await ops.block();
    if (row && block.timestamp >= BigInt(row.expires)) {
      // Read at the exact block used to establish expiry. If the nonce was
      // consumed, the only safe outcome is to reconcile the original intent.
      if (row.payment && await ops.token('authorizationState',[input.owner,input.intentId],block.number)) {
        return {pending:true};
      }
      return finish(null,true);
    }

    if (!row) {
      if (!await ops.vault({...input,blockNumber:block.number})) {
        throw fail(400,'This Fuji vault does not match the published runtime, connected owner, USDC token and platform.');
      }
      const [name,version,decimals] = await Promise.all(['name','version','decimals'].map(fn=>ops.token(fn,[],block.number)));
      if (name !== 'USD Coin' || version !== '2' || decimals !== 6) throw fail(503,'The Fuji USDC contract could not be verified.');
      row = await remember({
        input, origin, validAfter:Number(block.timestamp)-45,
        expires:Number(block.timestamp)+timeoutSeconds, fromBlock:String(block.number)
      });
    }

    const challenge = challengeFor(input,origin);
    if (!header && !row.payment) {
      return {challenge, authorization:{nonce:input.intentId,validAfter:String(row.validAfter),validBefore:String(row.expires)}};
    }
    if (header) {
      const payment = await ops.signature(header,input.owner,Number(block.timestamp),challenge);
      const auth = payment.payload.authorization;
      if (auth.nonce !== input.intentId || auth.validAfter !== String(row.validAfter) || auth.validBefore !== String(row.expires)) {
        throw fail(400,'The wallet signature does not match this payment intent.');
      }
      if (row.payment && JSON.stringify(row.payment.payload.authorization) !== JSON.stringify(auth)) {
        throw fail(409,'This payment intent already has a different authorization.');
      }
      if (!row.payment) {
        const [balance,used] = await Promise.all([
          ops.token('balanceOf',[input.owner],block.number),
          ops.token('authorizationState',[input.owner,input.intentId],block.number)
        ]);
        if (!used && balance < BigInt(input.amount)) throw fail(422,'The connected wallet has insufficient Fuji test USDC.');
        if (block.timestamp+10n >= BigInt(row.expires)) throw fail(409,'This signature is about to expire. Check the existing intent again.');
        // Persist one exact authorization before asking the facilitator to move funds.
        row = await remember({...row,payment});
        if (used) {
          const proof = await ops.recover(row,{requireExactBlockDelta:false});
          return proof ? finish(proof) : {pending:true};
        }
      }
    }

    if (!row.verified) {
      const verified = await ops.facilitator('/verify',row.payment);
      if (verified.isValid !== true || (verified.payer && !equalAddress(verified.payer,input.owner))) {
        throw fail(422,'The facilitator could not verify this Fuji payment. Recheck the same intent before starting another.');
      }
      row = await remember({...row,verified:true});
    }

    let settled;
    try { settled = await ops.facilitator('/settle',row.payment); } catch { /* The original authorization may still settle. */ }
    if (hashPattern.test(settled?.transaction ?? '') && (!settled.network || settled.network === network)) {
      row = await remember({...row,txHash:settled.transaction});
    }
    const proof = await ops.recover(row,{requireExactBlockDelta:false});
    return proof ? finish(proof) : {pending:true};
  }
  return async (input,origin,header) => {
    if (active) return {pending:true};
    active = true;
    try { return await process(input,origin,header); } finally { active = false; }
  };
}
