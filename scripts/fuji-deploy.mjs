import { readFile } from 'node:fs/promises';
import { encodeDeployData, encodeFunctionData, decodeFunctionResult, parseAbi, isHex, getAddress } from 'viem';
import { USDC, erc20, argsOf, address, checkedClient, safeError } from './fuji-preflight.mjs';

const artifactPath = new URL('../contracts/out/OldubittiVault.sol/OldubittiVault.json', import.meta.url);
const readAbi = parseAbi([
  'function owner() view returns (address)', 'function platform() view returns (address)',
  'function token() view returns (address)', 'function currentGrantId() view returns (uint256)',
  'function createGrant(address,uint256,uint256,uint256,address[],address[])',
]);
const equal = (a, b) => a.toLowerCase() === b.toLowerCase();
function requireDistinct(a, b, label) { if (equal(a, b)) throw new Error(`${label} addresses must be different.`); }
async function artifact() {
  let a;
  try { a = JSON.parse(await readFile(artifactPath, 'utf8')); } catch { throw new Error('Contract artifact missing: run forge build --root contracts.'); }
  if (!a.bytecode?.object || !a.abi) throw new Error('Invalid vault build artifact.');
  return a;
}
function createData(a, owner, platform) {
  return encodeDeployData({ abi: a.abi, bytecode: a.bytecode.object, args: [USDC, owner, platform] });
}
async function checkedVault(client, a, opts, owner, platform) {
  const vault = address(opts.vault, 'vault');
  if (!opts['deploy-tx'] || !isHex(opts['deploy-tx']) || opts['deploy-tx'].length !== 66) throw new Error('A 32-byte deployment transaction hash is required.');
  const [receipt, tx, code] = await Promise.all([
    client.getTransactionReceipt({ hash: opts['deploy-tx'] }), client.getTransaction({ hash: opts['deploy-tx'] }), client.getCode({ address: vault }),
  ]);
  if (receipt.status !== 'success' || !receipt.contractAddress || !equal(receipt.contractAddress, vault) || tx.to !== null || !equal(tx.from, owner) || !equal(tx.input, createData(a, owner, platform)) || !code || code === '0x') throw new Error('Deployment receipt or bytecode does not match this local vault build and constructor.');
  const values = await Promise.all(['owner', 'platform', 'token'].map(functionName => client.readContract({ address: vault, abi: readAbi, functionName })));
  if (!equal(values[0], owner) || !equal(values[1], platform) || !equal(values[2], USDC)) throw new Error('Vault owner, platform or token mismatch.');
  return vault;
}
async function main() {
  const [mode, ...argv] = process.argv.slice(2);
  if (!['deploy', 'grant', 'fund'].includes(mode)) throw new Error('Usage: node scripts/fuji-deploy.mjs deploy|grant|fund --owner ADDRESS --platform ADDRESS [mode options]');
  const common = ['owner', 'platform', 'rpc'];
  const allowed = mode === 'deploy' ? common : mode === 'fund' ? [...common, 'vault', 'deploy-tx'] : [...common, 'vault', 'deploy-tx', 'agent', 'seller-a', 'payout-a', 'seller-b', 'payout-b', 'expiry'];
  const opts = argsOf(argv, allowed);
  const owner = address(opts.owner, 'owner');
  const platform = address(opts.platform, 'platform');
  requireDistinct(owner, USDC, 'Owner and USDC');
  requireDistinct(platform, USDC, 'Platform and USDC');
  const a = await artifact();
  const client = await checkedClient(opts.rpc);
  let to, data, summary;
  if (mode === 'deploy') {
    data = createData(a, owner, platform);
    summary = { token: USDC, owner, platform };
  } else {
    const vault = await checkedVault(client, a, opts, owner, platform);
    requireDistinct(vault, platform, 'Vault and platform');
    if (mode === 'fund') {
      const [vaultBalance, ownerBalance] = await Promise.all([vault, owner].map(account => client.readContract({ address: USDC, abi: erc20, functionName: 'balanceOf', args: [account] })));
      if (vaultBalance !== 0n) throw new Error('Vault already holds USDC; refusing to prepare a second funding transfer.');
      if (ownerBalance < 20_000_000n) throw new Error('Owner has less than 20 test USDC.');
      to = USDC;
      data = encodeFunctionData({ abi: erc20, functionName: 'transfer', args: [vault, 20_000_000n] });
      summary = { vault, testUSDC: '20', note: 'Direct ERC-20 transfer; x402 remains unverified.' };
    } else {
      if (await client.readContract({ address: vault, abi: readAbi, functionName: 'currentGrantId' }) !== 0n) throw new Error('A grant already exists; refusing to prepare a replacement.');
      const agent = address(opts.agent, 'agent');
      const sellers = [address(opts['seller-a'], 'seller-a'), address(opts['seller-b'], 'seller-b')];
      const payouts = [address(opts['payout-a'], 'payout-a'), address(opts['payout-b'], 'payout-b')];
      requireDistinct(sellers[0], sellers[1], 'Seller');
      requireDistinct(payouts[0], payouts[1], 'Payout');
      for (const payout of payouts) { requireDistinct(payout, vault, 'Payout and vault'); requireDistinct(payout, platform, 'Payout and platform'); requireDistinct(payout, USDC, 'Payout and USDC'); }
      if (!/^\d+$/.test(opts.expiry || '')) throw new Error('Expiry must be a Unix timestamp in seconds.');
      const expiry = BigInt(opts.expiry);
      const block = await client.getBlock();
      if (expiry <= block.timestamp || expiry > block.timestamp + 86400n) throw new Error('Expiry must be in the next 24 hours.');
      to = vault;
      data = encodeFunctionData({ abi: readAbi, functionName: 'createGrant', args: [agent, 10_000_000n, 20_000_000n, expiry, sellers, payouts] });
      summary = { vault, agent, sellers, payouts, perTaskCapUSDC: '10', totalLimitUSDC: '20', expiry: expiry.toString() };
    }
  }
  const tx = { account: owner, ...(to ? { to } : {}), data, value: 0n };
  const simulation = await client.call(tx);
  if (mode === 'fund' && (!simulation.data || !decodeFunctionResult({ abi: erc20, functionName: 'transfer', data: simulation.data }))) throw new Error('USDC transfer simulation did not return true.');
  const gas = await client.estimateGas(tx);
  console.log(JSON.stringify({ status: 'UNSIGNED — NOT BROADCAST', chainId: 43113, operation: mode, summary, transaction: { from: owner, to: to || null, data, value: '0x0', gasEstimate: gas.toString() }, note: 'State and gas can change before signing; re-run and review immediately before each transaction.' }, null, 2));
}
main().catch(error => { console.error(`Preparation failed: ${safeError(error)}`); process.exitCode = 1; });
