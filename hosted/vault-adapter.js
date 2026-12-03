import { createWalletClient, encodeFunctionData, http, keccak256, parseEventLogs } from 'viem';
import { avalancheFuji } from 'viem/chains';
import { quoteTypedData } from '@oldubitti/protocol';
import { client, deployTx, readVault, vaultAbi, vaultAddress } from './fuji.js';

export function createVaultAdapter(db, account) {
  if (!account) return null;
  const wallet = createWalletClient({chain:avalancheFuji, account, transport:http(
    'https://api.avax-test.network/ext/bc/C/rpc', {timeout:4500,retryCount:0}
  )});
  db.exec(`CREATE TABLE IF NOT EXISTS broadcasts (
    task TEXT NOT NULL, action TEXT NOT NULL, hash TEXT NOT NULL, raw TEXT NOT NULL,
    finished INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(task,action)
  );`);
  const byAction = db.prepare('SELECT * FROM broadcasts WHERE task=? AND action=?');
  const finish = db.prepare('UPDATE broadcasts SET finished=1 WHERE task=? AND action=?');
  const pending = db.prepare('SELECT * FROM broadcasts WHERE finished=0 LIMIT 1');
  let busy = false;
  async function receipt(row, rebroadcast) {
    let found = await client.getTransactionReceipt({hash:row.hash}).catch(() => null);
    if (!found && rebroadcast) {
      await wallet.sendRawTransaction({serializedTransaction:row.raw}).catch(() => {});
      found = await client.waitForTransactionReceipt({hash:row.hash, timeout:6500, pollingInterval:600,
        checkReplacement:false}).catch(() => null);
    }
    if (found) finish.run(row.task,row.action);
    return found;
  }

  async function send(taskId, action, functionName, args) {
    if (busy) return null;
    busy = true;
    try {
      const previous = byAction.get(taskId,action);
      if (previous) return await receipt(previous,true);
      const unfinished = pending.get();
      if (unfinished && !await receipt(unfinished,true)) return null;
      const {request} = await client.simulateContract({account,address:vaultAddress,abi:vaultAbi,functionName,args});
      const prepared = await wallet.prepareTransactionRequest({
        to:vaultAddress, data:request.data ?? encodeFunctionData({abi:vaultAbi,functionName,args}), value:0n,
      });
      const raw = await account.signTransaction(prepared);
      const hash = keccak256(raw);
      db.prepare('INSERT INTO broadcasts(task,action,hash,raw) VALUES(?,?,?,?)').run(taskId,action,hash,raw);
      return await receipt({task:taskId,action,hash,raw},true);
    } finally { busy = false; }
  }

  const state = async taskId => Number((await readVault('tasks',[taskId]))[4]);
  const eventFromReceipt = (tx,eventName,taskId) => {
    if (!tx || tx.status !== 'success') return null;
    const [log] = parseEventLogs({
      abi:vaultAbi, eventName, strict:true,
      logs:tx.logs.filter(log => log.address.toLowerCase() === vaultAddress.toLowerCase()),
    }).filter(log => log.args.taskId === taskId);
    return log ?? null;
  };
  async function releaseEvent(taskId) {
    const first = (await client.getTransactionReceipt({hash:deployTx})).blockNumber;
    const latest = await client.getBlockNumber();
    for (let end=latest; end >= first; end-=1800n) {
      const [event] = await client.getContractEvents({address:vaultAddress,abi:vaultAbi,eventName:'TaskReleased',
        args:{taskId},fromBlock:end-1799n > first ? end-1799n : first,toBlock:end,strict:true});
      if (event) return event;
    }
    return null;
  }

  async function getSettlement({taskId,txHash}) {
    const tx = txHash ? await client.getTransactionReceipt({hash:txHash}).catch(() => null) : null;
    const row = byAction.get(taskId,'settle');
    const confirmed = tx ?? (row && await receipt(row,!busy));
    const event = eventFromReceipt(confirmed,'TaskSettled',taskId);
    if (event) {
      const {seller,payout,sellerNet,platformFee,released} = event.args;
      return {status:'settled', txHash:event.transactionHash, receipt:{
        network:'fuji', chainId:43113, vaultAddress, taskId, txHash:event.transactionHash,
        seller,payout,sellerNet:Number(sellerNet),platformFee:Number(platformFee),released:Number(released)
      }};
    }
    if (confirmed?.status === 'reverted') return {status:'failed'};
    if (!row && await state(taskId) === 1) return {status:'absent'};
    return {status:'unknown', ...(row ? {txHash:row.hash} : {})};
  }

  return {
    async getTask({taskId}) {
      const row = byAction.get(taskId,'reserve');
      let current = await state(taskId);
      if (current === 0 && row && !row.finished) {
        await receipt(row,!busy);
        current = await state(taskId);
      }
      return {status:[row && !byAction.get(taskId,'reserve')?.finished ? 'unknown' : 'absent','reserved','settled','released'][current]};
    },
    async reserve({taskId,termsHash,cap,expiry}) {
      try {
        const tx = await send(taskId,'reserve','reserveTask',[taskId,termsHash,BigInt(cap),BigInt(expiry)]);
        if (!tx) return {status:'unknown'};
        if (eventFromReceipt(tx,'TaskReserved',taskId)) return {status:'reserved',txHash:tx.transactionHash};
        return {status:'rejected'};
      } catch (error) {
        if (await state(taskId) === 1) return {status:'reserved'};
        if (error.walk?.(e => e.name === 'ContractFunctionRevertedError')) return {status:'rejected'};
        throw error;
      }
    },
    async settle({taskId,quote}) {
      const tx = await send(taskId,'settle','settleTask',[taskId,quoteTypedData(vaultAddress,quote).message,quote.signature]);
      return getSettlement({taskId,txHash:tx?.transactionHash});
    },
    getSettlement,
    async release({taskId}) {
      const tx = await send(taskId,'release','releaseTask',[taskId]);
      if (!eventFromReceipt(tx,'TaskReleased',taskId)) return {status:'unknown'};
      return {status:'released', txHash:tx.transactionHash};
    },
    async getRelease({taskId}) {
      const row = byAction.get(taskId,'release');
      const tx = row && await receipt(row,!busy);
      const event = eventFromReceipt(tx,'TaskReleased',taskId) ?? (await state(taskId) === 3 ? await releaseEvent(taskId) : null);
      return event ? {status:'released',txHash:event.transactionHash} : {status:'unknown'};
    }
  };
}
