import { createPublicClient, http, getAddress, isAddress, formatEther, formatUnits, parseAbi } from 'viem';
import { avalancheFuji } from 'viem/chains';
import { pathToFileURL } from 'node:url';

export const USDC = '0x5425890298aed601595a70AB815c96711a31Bc65';
export const RPC = 'https://api.avax-test.network/ext/bc/C/rpc';
export const REGISTRY = 'https://developers.circle.com/stablecoins/usdc-contract-addresses.md';
export const erc20 = parseAbi(['function decimals() view returns (uint8)', 'function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)']);

export function argsOf(argv, allowed) {
  const result = {};
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    if (!flag?.startsWith('--') || !allowed.includes(flag.slice(2)) || result[flag.slice(2)] !== undefined || !argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error('Invalid or duplicate arguments.');
    result[flag.slice(2)] = argv[i + 1];
  }
  return result;
}
export function address(input, label) {
  if (!input || !isAddress(input, { strict: true }) || /^0x0{40}$/i.test(input)) throw new Error(`${label} must be a nonzero EVM address.`);
  return getAddress(input);
}
export function safeError(error) {
  const message = error?.message || '';
  if (/^(Invalid or duplicate arguments|Wrong chain:|Circle registry|USDC contract code|.*must be a nonzero EVM address|Usage:|Contract artifact missing:|Invalid vault build artifact|.*addresses must be different|A 32-byte deployment transaction hash|Deployment receipt or bytecode|Vault owner, platform or token|Vault already holds USDC|Owner has less than|A grant already exists|Expiry must be)/.test(message) && !message.includes('\n')) return message;
  return 'Network, simulation, or transaction lookup failed; verify the RPC and chain state.';
}
export async function checkedClient(rpc) {
  const client = createPublicClient({ chain: avalancheFuji, transport: http(rpc || RPC, { timeout: 12000, retryCount: 0 }) });
  if (await client.getChainId() !== 43113) throw new Error('Wrong chain: Fuji 43113 required.');
  const response = await fetch(REGISTRY, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Circle registry unavailable.');
  const line = (await response.text()).split('\n').find(line => /^\|\s*Avalanche Fuji\s*\|/i.test(line));
  const found = line?.match(/0x[a-fA-F0-9]{40}/)?.[0];
  if (!found || found.toLowerCase() !== USDC.toLowerCase()) throw new Error('Circle registry does not match the pinned Fuji USDC address.');
  if (!(await client.getCode({ address: USDC })) || await client.readContract({ address: USDC, abi: erc20, functionName: 'decimals' }) !== 6) throw new Error('USDC contract code or decimals check failed.');
  return client;
}
export async function preflight(owner, rpc) {
  const client = await checkedClient(rpc);
  const [avax, usdc, block] = await Promise.all([
    client.getBalance({ address: owner }),
    client.readContract({ address: USDC, abi: erc20, functionName: 'balanceOf', args: [owner] }),
    client.getBlockNumber(),
  ]);
  return { chainId: 43113, block: block.toString(), owner, usdcAddress: USDC, decimals: 6, nativeAVAX: formatEther(avax), testUSDC: formatUnits(usdc, 6), registry: REGISTRY, explorer: `https://testnet.snowtrace.io/address/${owner}`, sufficientFor20USDC: usdc >= 20_000_000n, hasNativeGas: avax > 0n };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const options = argsOf(process.argv.slice(2), ['owner', 'rpc']);
    console.log(JSON.stringify(await preflight(address(options.owner, 'owner'), options.rpc), null, 2));
  } catch (error) {
    console.error(`Preflight failed: ${safeError(error)}`);
    process.exitCode = 1;
  }
}
