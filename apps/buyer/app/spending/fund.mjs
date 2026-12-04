import { address, FUJI_HEX, FUJI_ID, same, USDC } from './vault.mjs';

const path = '/api/personal/fund';
const network = 'eip155:43113';
const noncePattern = /^0x[0-9a-f]{64}$/;
const fields = [
  ['from','address'],['to','address'],['value','uint256'],
  ['validAfter','uint256'],['validBefore','uint256'],['nonce','bytes32']
].map(([name,type])=>({name,type}));
const domainFields = [
  ['name','string'],['version','string'],['chainId','uint256'],['verifyingContract','address']
].map(([name,type])=>({name,type}));
const nonce = () => '0x'+Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const intentKey = (owner,vault) => 'oldubitti:fuji-fund:'+owner.toLowerCase()+':'+vault.toLowerCase();

export function acknowledgePersonalFunding({owner,vault,transaction}) {
  const key = intentKey(owner,vault);
  const previous = JSON.parse(localStorage.getItem(key) || 'null');
  if (previous?.transaction === transaction) localStorage.removeItem(key);
}

function decodeHeader(value) {
  try {
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value),ch=>ch.charCodeAt(0))));
  } catch {
    throw Error('The x402 server returned an invalid payment header.');
  }
}

function encodeHeader(value) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))));
}

async function requireWallet(provider, owner) {
  if (!provider?.request) throw Error('Connect a browser wallet first.');
  if (await provider.request({method:'eth_chainId'}) !== FUJI_HEX) throw Error('Switch the wallet to Avalanche Fuji before funding.');
  const [account] = await provider.request({method:'eth_accounts'});
  if (!same(account,owner)) throw Error('Select the vault owner account before signing.');
}

function validateChallenge(response, endpoint, input) {
  const challenge = decodeHeader(response.headers.get('payment-required'));
  const [terms] = challenge?.accepts ?? [];
  const auth = response.body.authorization;
  const start = Number(auth?.validAfter), end = Number(auth?.validBefore), now = Math.floor(Date.now()/1000);
  if (challenge?.x402Version !== 2 || challenge.accepts.length !== 1 ||
      challenge.resource?.url !== new URL(endpoint,location.origin).href ||
      terms?.scheme !== 'exact' || terms.network !== network || terms.amount !== input.amount ||
      !same(terms.asset,USDC) || !same(terms.payTo,input.vault) || terms.maxTimeoutSeconds !== 300 ||
      terms.extra?.name !== 'USD Coin' || terms.extra?.version !== '2' ||
      terms.extra?.assetTransferMethod !== 'eip3009' || auth?.nonce !== input.intentId ||
      typeof auth.validAfter !== 'string' || typeof auth.validBefore !== 'string' ||
      !/^\d{1,12}$/.test(auth.validAfter) || !/^\d{1,12}$/.test(auth.validBefore) ||
      start > now || end <= now+10 || end > now+315 || end-start !== 345) {
    throw Error('The x402 offer does not match the requested owner vault, Fuji token, amount and signing window.');
  }
  return {challenge,terms,authorization:{
    from:input.owner,to:input.vault,value:input.amount,nonce:auth.nonce,validAfter:auth.validAfter,validBefore:auth.validBefore
  }};
}

function verifyProof(response, input) {
  const proof = response.body;
  const header = decodeHeader(response.headers.get('payment-response'));
  if (proof.success !== true || proof.intentId !== input.intentId || header?.success !== true || proof.network !== network || header.network !== network ||
      typeof proof.transaction !== 'string' || !/^0x[0-9a-f]{64}$/i.test(proof.transaction) ||
      header.transaction !== proof.transaction || !same(proof.asset,USDC) || !same(proof.payTo,input.vault) ||
      !same(proof.payer,input.owner) || !same(header.payer,input.owner) || proof.amount !== input.amount) {
    throw Error('The payment receipt does not match this vault and amount. Check the same intent again.');
  }
  return proof;
}

/** Opens the wallet's exact x402 signature prompt, or reconciles this vault's pending intent. */
export async function fundPersonalVault({provider,owner,vault,amount,onStatus = () => {}}) {
  const payer = address(owner,'wallet owner');
  const payTo = address(vault,'personal vault address');
  if (typeof amount !== 'bigint' || amount < 1n || String(amount).length > 30) throw Error('Enter a valid test USDC amount.');
  if (!navigator.locks?.request) throw Error('Use a browser that supports exclusive payment checks.');

  const key = intentKey(payer,payTo);
  return navigator.locks.request(key,async () => {
    await requireWallet(provider,payer);
    const previous = localStorage.getItem(key);
    const saved = previous ? JSON.parse(previous) : null;
    const requested = String(amount);
    if (saved && (!noncePattern.test(saved.intentId) || !/^[1-9]\d{0,29}$/.test(saved.amount))) {
      throw Error('The saved Fuji funding intent is malformed. Its status must be verified before starting another.');
    }
    // An amount change can reconcile the previous payment; it cannot start a
    // second one while the first is unsigned, submitted or ambiguous.
    const payment = saved ?? {intentId:nonce(),amount:requested};
    const input = {owner:payer,vault:payTo,amount:payment.amount,intentId:payment.intentId};
    localStorage.setItem(key,JSON.stringify(payment));
    const endpoint = path;
    async function call(signature) {
      const response = await fetch(endpoint,{
        method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000),
        headers:{'content-type':'application/json',...(signature ? {'payment-signature':signature} : {})},
        body:JSON.stringify(input)
      });
      const body = await response.json().catch(()=>({}));
      if (response.status === 410 && body.status === 'expired') {
        localStorage.removeItem(key);
        throw Object.assign(Error('The previous Fuji funding intent expired without settling. You can start a new payment.'),{code:'FUNDING_EXPIRED'});
      }
      if (![200,202,402].includes(response.status)) throw Error(body.error || 'The same Fuji funding intent must be checked again.');
      return {status:response.status,headers:response.headers,body};
    }

    onStatus('Checking the Fuji funding intent…');
    let result = await call();
    if (result.status === 402) {
      if (payment.amount !== requested) throw Error('A previous funding intent is still open. Enter its original amount or wait for it to expire.');
      const {challenge,terms,authorization} = validateChallenge(result,endpoint,input);
      await requireWallet(provider,payer);
      onStatus('Review the exact test USDC payment in your wallet…');
      let signature;
      try {
        signature = await provider.request({method:'eth_signTypedData_v4',params:[payer,JSON.stringify({
          domain:{name:'USD Coin',version:'2',chainId:FUJI_ID,verifyingContract:USDC},
          primaryType:'TransferWithAuthorization',
          types:{EIP712Domain:domainFields,TransferWithAuthorization:fields},
          message:authorization
        })]});
      } catch (error) {
        if (Number(error?.code) === 4001 && !payment.signed) localStorage.removeItem(key);
        throw error;
      }
      localStorage.setItem(key,JSON.stringify({...payment,signed:true}));
      await requireWallet(provider,payer);
      onStatus('Verifying the Fuji payment…');
      result = await call(encodeHeader({x402Version:2,resource:challenge.resource,accepted:terms,payload:{authorization,signature}}));
    }
    for (let attempts=0; result.status===202 && attempts<3; attempts++) {
      onStatus('Payment pending. Checking the same Fuji authorization…');
      await new Promise(resolve=>setTimeout(resolve,4000));
      result = await call();
    }
    if (result.status === 202) {
      onStatus('Payment pending. Use the funding button again to check this same payment.');
      return {status:'pending',pending:true,intentId:input.intentId};
    }
    if (result.status !== 200) throw Error('A Fuji payment receipt is not ready. Recheck the same intent.');
    const proof = verifyProof(result,input);
    // Keep the settled intent recoverable across refresh until the UI records it.
    localStorage.setItem(key,JSON.stringify({...payment,transaction:proof.transaction}));
    onStatus('Fuji test USDC funding confirmed.');
    return proof;
  });
}
