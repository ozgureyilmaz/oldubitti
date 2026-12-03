import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { createPublicClient, createWalletClient, http } from 'viem';
import { avalancheFuji } from 'viem/chains';
import { quoteTypedData } from '@oldubitti/protocol';

const artifact = async (source, name) => JSON.parse(await readFile(
  new URL('../contracts/out/' + source + '/' + name + '.json', import.meta.url), 'utf8'));

async function unusedPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

// This fixture always starts its own disposable node. It has no external RPC option.
export async function startChain() {
  const [vault, token] = await Promise.all([
    artifact('OldubittiVault.sol', 'OldubittiVault'), artifact('OldubittiVault.t.sol', 'TestToken')
  ]);
  const port = await unusedPort();
  const child = spawn('anvil', ['--host', '127.0.0.1', '--port', String(port), '--chain-id', '43113',
    '--mnemonic-random', '--silent'], { stdio: 'ignore' });
  const url = 'http://127.0.0.1:' + port;
  const transport = http(url, {retryCount: 0, timeout: 3000});
  const chain = avalancheFuji;
  const client = createPublicClient({chain, transport, pollingInterval: 40, cacheTime: 0});
  const wallet = createWalletClient({chain, transport});
  const exited = new Promise(resolve => child.once('exit', resolve));
  let startupError;
  child.once('error', error => { startupError = error; });
  async function close() {
    if (child.pid && child.exitCode === null && !child.signalCode) { child.kill('SIGTERM'); await exited; }
  }
  try {
    let accounts;
    for (let i = 0; i < 100; i++) {
      if (startupError || child.exitCode !== null) throw startupError || Error('Anvil stopped');
      try {
        if (await client.getChainId() === 43113 && (await client.request({method:'web3_clientVersion'})).includes('anvil')) {
          accounts = await wallet.getAddresses(); break;
        }
      } catch { /* Wait for the new local node to start listening. */ }
      await delay(50);
    }
    if (!accounts?.[4]) throw Error('Local Anvil startup failed');
    const [owner, agent, platform, payoutA, payoutB] = accounts;
    // Serialize submissions from the same unlocked test accounts, including deployments.
    let tail = Promise.resolve();
    function submit(action) {
      const work = tail.then(async () => {
        const hash = await action();
        const receipt = await client.waitForTransactionReceipt({hash, timeout: 10_000});
        if (receipt.status !== 'success') throw Error('Local transaction reverted');
        return receipt;
      });
      tail = work.catch(() => {});
      return work;
    }
    const deploy = (a, args) => submit(() => wallet.deployContract({
      account: owner, abi: a.abi, bytecode: a.bytecode.object, args
    }));
    const tokenAddress = (await deploy(token, [])).contractAddress;
    const write = (address, abi, functionName, args, account = agent) =>
      submit(() => wallet.writeContract({account, address, abi, functionName, args}));
    const read = (address, abi, functionName, args = []) =>
      client.readContract({address, abi, functionName, args});
    const known = new Set();
    async function prepare(sellers) {
      const receipt = await deploy(vault, [tokenAddress, owner, platform]);
      const address = receipt.contractAddress;
      const expires = Math.floor(Date.now()/1000) + 3600;
      await write(tokenAddress, token.abi, 'mint', [address, 20_000_000n], owner);
      await write(address, vault.abi, 'createGrant', [agent, 10_000_000n, 20_000_000n,
        BigInt(expires), sellers.map(s => s.signer), sellers.map(s => s.payout)], owner);
      known.add(address.toLowerCase());
      return { address, fromBlock: receipt.blockNumber, expires };
    }
    async function balance({address}) {
      const [free, reserved] = await Promise.all(['availableBalance','totalReserved'].map(fn => read(address, vault.abi, fn)));
      return {free:Number(free), reserved:Number(reserved)};
    }
    function adapter({address, fromBlock}) {
      // Only this process can dispatch transactions for this disposable chain.
      // A lost RPC response keeps its task marked until an event proves the outcome.
      const reserveSent = new Set(), settleSent = new Set();
      const taskState = async taskId => Number((await read(address, vault.abi, 'tasks', [taskId]))[4]);
      async function getSettlement({taskId, txHash}) {
        const logs = await client.getContractEvents({address, abi:vault.abi, eventName:'TaskSettled',
          args:{taskId}, fromBlock, toBlock:'latest', strict:true});
        if (!logs.length) {
          if (txHash && (await client.getTransactionReceipt({hash:txHash})).status === 'reverted') return {status:'failed'};
          if (!txHash && !settleSent.has(taskId) && await taskState(taskId) === 1) return {status:'absent'};
          return {status:'unknown'};
        }
        const log = logs[0];
        const {seller, payout, sellerNet, platformFee, released} = log.args;
        return {status:'settled', txHash:log.transactionHash, receipt:{
          network:'local-anvil', chainId:43113, vaultAddress:address, taskId, txHash:log.transactionHash,
          seller, payout, sellerNet:Number(sellerNet), platformFee:Number(platformFee), released:Number(released)
        }};
      }
      return {
        getTask: async ({taskId}) => ({status: [
          reserveSent.has(taskId) ? 'unknown' : 'absent','reserved','settled','released'
        ][await taskState(taskId)]}),
        getRelease: async ({taskId}) => {
          const [log] = await client.getContractEvents({address, abi:vault.abi, eventName:'TaskReleased',
            args:{taskId}, fromBlock, toBlock:'latest', strict:true});
          return log ? {status:'released',txHash:log.transactionHash} : {status:'unknown'};
        },
        reserve: async ({taskId,termsHash,cap,expiry}) => {
          try {
            const args = [taskId,termsHash,BigInt(cap),BigInt(expiry)];
            await client.simulateContract({account:agent,address,abi:vault.abi,functionName:'reserveTask',args});
            reserveSent.add(taskId);
            const receipt = await write(address,vault.abi,'reserveTask',args);
            return {status:'reserved',txHash:receipt.transactionHash};
          } catch (err) {
            if (await taskState(taskId) === 1) return {status:'reserved'};
            if (err.walk?.(e => e.name === 'ContractFunctionRevertedError')) return {status:'rejected'};
            throw err;
          }
        },
        settle: async ({taskId,quote}) => {
          settleSent.add(taskId);
          const receipt = await write(address,vault.abi,'settleTask',[taskId,quoteTypedData(address,quote).message,quote.signature]);
          return getSettlement({taskId, txHash:receipt.transactionHash});
        },
        release: async ({taskId}) => {
          const receipt = await write(address,vault.abi,'releaseTask',[taskId]);
          return {status:'released',txHash:receipt.transactionHash};
        }, getSettlement
      };
    }
    const tokenBalance = async address => Number(await read(tokenAddress, token.abi, 'balanceOf', [address]));
    return { client, platform, payouts:[payoutA,payoutB], known, prepare, balance, adapter, tokenBalance, close };
  } catch (error) { await close(); throw error; }
}
