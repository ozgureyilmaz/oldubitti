import { parseEventLogs, verifyTypedData } from 'viem';
import { client, network, readUsdc, readVault, usdc, usdcAbi, vaultAddress } from './fuji.js';

const facilitator = 'https://facilitator.ultravioletadao.xyz';
const origin = 'https://oldubitti.solodot.io';
export const fundingAmount = 20_000_000n;
export const resource = {url:origin+'/api/fund', description:'Fund the buyer vault with 20 Fuji test USDC', mimeType:'application/json'};
export const terms = {
  scheme:'exact', network, amount:String(fundingAmount), asset:usdc, payTo:vaultAddress, maxTimeoutSeconds:300,
  extra:{name:'USD Coin', version:'2', assetTransferMethod:'eip3009'}
};
export const challenge = {x402Version:2, resource, accepts:[terms]};
export const equalAddress = (a,b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
export const hashPattern = /^0x[0-9a-fA-F]{64}$/;
const shortError = (status,message) => Object.assign(Error(message),{status});

export function encodeHeader(value) {
  return Buffer.from(JSON.stringify(value),'utf8').toString('base64');
}

function parseSignature(header) {
  if (header.length > 4096 || !/^[A-Za-z0-9+/]+={0,2}$/.test(header)) throw shortError(400,'Geçersiz ödeme başlığı.');
  try { return JSON.parse(Buffer.from(header,'base64').toString('utf8')); }
  catch { throw shortError(400,'Geçersiz ödeme başlığı.'); }
}

export async function validatePayment(header, payer, now = Math.floor(Date.now()/1000), expected = challenge) {
  const {resource, accepts:[terms]} = expected;
  const input = parseSignature(header);
  const req = input?.accepted, auth = input?.payload?.authorization, signature = input?.payload?.signature;
  if (input?.x402Version !== 2 || input?.resource?.url !== resource.url ||
      req?.scheme !== terms.scheme || req?.network !== network || req?.amount !== terms.amount ||
      !equalAddress(req?.asset,usdc) || !equalAddress(req?.payTo,terms.payTo) ||
      req?.maxTimeoutSeconds !== terms.maxTimeoutSeconds || req?.extra?.name !== terms.extra.name ||
      req?.extra?.version !== terms.extra.version ||
      (req.extra.assetTransferMethod ?? 'eip3009') !== 'eip3009' ||
      !equalAddress(auth?.from,payer) || !equalAddress(auth?.to,terms.payTo) || auth?.value !== terms.amount ||
      !hashPattern.test(auth?.nonce ?? '') || !/^0x[0-9a-fA-F]{130}$/.test(signature ?? '') ||
      !/^\d{1,12}$/.test(auth?.validAfter ?? '') || !/^\d{1,12}$/.test(auth?.validBefore ?? '') ||
      Number(auth.validAfter) >= Number(auth.validBefore) || Number(auth.validBefore) > now + terms.maxTimeoutSeconds + 15) {
    throw shortError(400,'Ödeme ağı, varlığı, kasa adresi, zaman aralığı veya bütçesi geçersiz.');
  }
  const authorization = {
    from:payer, to:terms.payTo, value:terms.amount, validAfter:String(auth.validAfter),
    validBefore:String(auth.validBefore), nonce:auth.nonce.toLowerCase()
  };
  const valid = await verifyTypedData({
    address:payer, signature,
    domain:{name:terms.extra.name, version:terms.extra.version, chainId:43113, verifyingContract:usdc},
    primaryType:'TransferWithAuthorization',
    types:{TransferWithAuthorization:[
      {name:'from',type:'address'}, {name:'to',type:'address'}, {name:'value',type:'uint256'},
      {name:'validAfter',type:'uint256'}, {name:'validBefore',type:'uint256'}, {name:'nonce',type:'bytes32'}
    ]},
    message:{...authorization, value:BigInt(terms.amount), validAfter:BigInt(authorization.validAfter), validBefore:BigInt(authorization.validBefore)}
  }).catch(() => false);
  if (!valid) throw shortError(400,'USDC ödeme imzası geçersiz.');
  return {x402Version:2, resource, accepted:terms, payload:{signature,authorization}};
}

export async function facilitatorCall(path, paymentPayload) {
  try {
    const res = await fetch(facilitator+path,{
      method:'POST', headers:{'content-type':'application/json', accept:'application/json'}, redirect:'manual',
      signal:AbortSignal.timeout(6500), body:JSON.stringify({x402Version:2,paymentPayload,paymentRequirements:paymentPayload.accepted})
    });
    if ((res.status >= 300 && res.status < 400) || res.status >= 500 ||
        !res.headers.get('content-type')?.includes('application/json')) {
      throw shortError(503, `x402 ${path} servisi yanıt veremedi (HTTP ${res.status}).`);
    }
    return await res.json();
  } catch (error) {
    throw error.status ? error : shortError(503, `x402 ${path} servisine bağlanılamadı.`);
  }
}

async function checkReceipt(row, txHash, requireExactBlockDelta) {
  const receipt = await client.getTransactionReceipt({hash:txHash}).catch(() => null);
  if (!receipt || receipt.status !== 'success') return null;
  const auth = row.authorization ?? row.payment.payload.authorization;
  const amount = BigInt(auth.value);
  const logs = receipt.logs.filter(log => equalAddress(log.address,usdc));
  const authorization = parseEventLogs({abi:usdcAbi, logs, eventName:'AuthorizationUsed', strict:true})
    .filter(log => equalAddress(log.args.authorizer,auth.from) && log.args.nonce === auth.nonce);
  const transfers = parseEventLogs({abi:usdcAbi,logs,eventName:'Transfer',strict:true})
    .filter(log => equalAddress(log.args.from,auth.from) && equalAddress(log.args.to,auth.to) && log.args.value === amount);
  if (authorization.length !== 1 || transfers.length !== 1) return null;
  const [before, after] = await Promise.all([
    readUsdc('balanceOf',[auth.to],receipt.blockNumber-1n),
    readUsdc('balanceOf',[auth.to],receipt.blockNumber),
  ]);
  if (requireExactBlockDelta && after-before !== amount) throw shortError(409,'Makbuz bulundu. Kasa bakiye farkı ayrı inceleme gerektiriyor.');
  return {success:true, transaction:txHash, payer:auth.from, network, amount:String(amount),
    asset:usdc, payTo:auth.to, blockNumber:String(receipt.blockNumber), balanceBefore:String(before), balanceAfter:String(after)};
}

export async function recover(row, {requireExactBlockDelta = true} = {}) {
  if (row.txHash) {
    const receipt = await checkReceipt(row,row.txHash,requireExactBlockDelta);
    if (receipt) return receipt;
  }
  const {from,nonce} = row.authorization ?? row.payment.payload.authorization;
  if (!await readUsdc('authorizationState',[from,nonce])) return null;
  const latest = await client.getBlockNumber();
  const minBlock = BigInt(row.fromBlock);
  // An unconfirmed signature is valid for at most five minutes. In a later
  // retry, scan the original interval, plus a small finality margin.
  const end = latest < minBlock + 2400n ? latest : minBlock + 2400n;
  for (let block = minBlock; block <= end; block += 100n) {
    const logs = await client.getContractEvents({address:usdc,abi:usdcAbi,eventName:'AuthorizationUsed',
      args:{authorizer:from,nonce},fromBlock:block,toBlock:block+99n < end ? block+99n : end,strict:true});
    if (logs.length) {
      const proof = await checkReceipt(row,logs[0].transactionHash,requireExactBlockDelta);
      if (proof) return proof;
      break;
    }
  }
  throw shortError(409,'İmza zincirde kullanılmış görünüyor. Makbuz başka bir ödeme yapılmadan incelenmeli.');
}

export function createFunding(store) {
  let active;
  async function process(header) {
    const [chainId,owner,token,name,version,decimals] = await Promise.all([
      client.getChainId(),readVault('owner'),readVault('token'),readUsdc('name'),readUsdc('version'),readUsdc('decimals')
    ]);
    if (chainId !== 43113 || !equalAddress(token,usdc) || name !== terms.extra.name || version !== terms.extra.version || decimals !== 6) {
      throw shortError(503,'Fuji kasa ve USDC yapılandırması doğrulanamadı.');
    }
    const payment = header ? await validatePayment(header,owner) : null;
    const remember = async (entry) => { await store.put('funding-v1',entry); return entry; };
    let row = await store.get('funding-v1');
    const matches = () => JSON.stringify(row?.payment?.payload) === JSON.stringify(payment?.payload);
    if (row?.receipt) {
      if (payment && !matches()) throw shortError(409,'Bu kasa fonlama isteği tamamlandı.');
      return {proof:row.receipt};
    }
    if (row) {
      const proof = await recover(row);
      if (proof) {
        await remember({...row,receipt:proof});
        if (payment && !matches()) throw shortError(409,'Bu kasa fonlama isteği tamamlandı.');
        return {proof};
      }
      const block = await client.getBlock();
      if (block.timestamp >= BigInt(row.payment.payload.authorization.validBefore)) {
        if (await readUsdc('authorizationState',[owner,row.payment.payload.authorization.nonce],block.number)) {
          throw shortError(409,'Zincirde kullanılan imzanın doğrulaması bekleniyor.');
        }
        // The old authorization cannot execute after this block.
        await store.delete('funding-v1');
        row = null;
      } else if (!payment || !matches()) {
        return {pending:true,expires:Number(row.payment.payload.authorization.validBefore)};
      }
    }
    const balance = await readUsdc('balanceOf',[vaultAddress]);
    if (balance !== 0n) throw shortError(409,'Kasada bakiye var. Yeni fonlama açılmadı.');
    if (!payment) return {challenge};
    const {validAfter,validBefore,nonce} = payment.payload.authorization;
    const block = await client.getBlock();
    if (block.timestamp <= BigInt(validAfter) || block.timestamp + 10n >= BigInt(validBefore)) throw shortError(400,'Ödeme imzası etkin değil ya da süresi bitmek üzere.');
    if (!row) {
      const [payerBalance, used] = await Promise.all([
        readUsdc('balanceOf',[owner],block.number),readUsdc('authorizationState',[owner,nonce],block.number),
      ]);
      if (payerBalance < fundingAmount || used) throw shortError(409,'Ödeyen hesabın bakiyesi yetersiz ya da imza daha önce kullanılmış.');
      const verified = await facilitatorCall('/verify',payment);
      if (verified.isValid !== true || (verified.payer && !equalAddress(verified.payer,owner))) {
        throw shortError(422,'Facilitator bu ödeme imzasını doğrulayamadı.');
      }
      row = await remember({payment,fromBlock:String(block.number)});
    }
    let settled;
    try { settled = await facilitatorCall('/settle',row.payment); } catch (error) {
      console.warn('x402 settlement attempt is pending', error.message);
    }
    if (hashPattern.test(settled?.transaction ?? '') && (!settled.network || settled.network === network)) {
      row = await remember({...row,txHash:settled.transaction});
    }
    const proof = await recover(row);
    if (!proof) return {pending:true,expires:Number(validBefore)};
    await remember({...row,receipt:proof});
    return {proof};
  }
  return async header => {
    if (active) return {pending:true};
    active = true;
    try { return await process(header); } finally { active = false; }
  };
}
