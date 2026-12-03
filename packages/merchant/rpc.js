import { createPublicClient, decodeEventLog, http, parseAbiItem } from 'viem';
import { avalancheFuji } from 'viem/chains';

const event = parseAbiItem('event TaskSettled(bytes32 indexed taskId, address indexed seller, address indexed payout, uint256 sellerNet, uint256 platformFee, uint256 released)');

/** Only trust vaults whose deployed identity has been independently verified. */
export function createSettlementVerifier({ client, isKnownVault, confirmations = 1 }) {
  if (!client || typeof isKnownVault !== 'function' || !Number.isSafeInteger(confirmations) || confirmations < 1) throw new Error('Invalid verifier configuration');
  return async ({ vaultAddress, taskId, quote, txHash }) => {
    try {
      if (!await isKnownVault(vaultAddress) || await client.getChainId() !== 43113) return false;
      const receipt = await client.getTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success' || (await client.getBlockNumber()) < receipt.blockNumber + BigInt(confirmations - 1)) return false;
      return receipt.logs.some((log) => {
        if (log.address.toLowerCase() !== vaultAddress.toLowerCase()) return false;
        try {
          const { args } = decodeEventLog({ abi: [event], data: log.data, topics: log.topics, strict: true });
          return args.taskId.toLowerCase() === taskId.toLowerCase() && args.seller.toLowerCase() === quote.seller.toLowerCase() && args.payout.toLowerCase() === quote.payout.toLowerCase() && args.sellerNet === BigInt(quote.sellerNet) && args.platformFee === BigInt(quote.platformFee);
        } catch { return false; }
      });
    } catch { return false; }
  };
}

export function createFujiSettlementVerifier({ rpcUrl, trustedVault, confirmations = 1 }) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(trustedVault || '') || !rpcUrl) throw new Error('Invalid RPC verifier configuration');
  const client = createPublicClient({ chain: avalancheFuji, transport: http(rpcUrl) });
  return createSettlementVerifier({ client, isKnownVault: (vault) => vault.toLowerCase() === trustedVault.toLowerCase(), confirmations });
}

const releasedEvent = parseAbiItem('event TaskReleased(bytes32 indexed taskId, uint256 amount)');
/** Release is irreversible in the trusted vault and proves this task cannot later settle. */
export function createReleaseVerifier({ client, isKnownVault, confirmations = 1 }) {
  if (!client || typeof isKnownVault !== 'function' || !Number.isSafeInteger(confirmations) || confirmations < 1) throw new Error('Invalid verifier configuration');
  return async ({ vaultAddress, taskId, txHash }) => {
    try {
      if (!await isKnownVault(vaultAddress) || await client.getChainId() !== 43113) return false;
      const receipt = await client.getTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success' || (await client.getBlockNumber()) < receipt.blockNumber + BigInt(confirmations - 1)) return false;
      return receipt.logs.some(log => {
        if (log.address.toLowerCase() !== vaultAddress.toLowerCase()) return false;
        try { return decodeEventLog({ abi: [releasedEvent], data: log.data, topics: log.topics, strict: true }).args.taskId.toLowerCase() === taskId.toLowerCase(); }
        catch { return false; }
      });
    } catch { return false; }
  };
}

export function createFujiReleaseVerifier({ rpcUrl, trustedVault, confirmations = 1 }) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(trustedVault || '') || !rpcUrl) throw new Error('Invalid RPC verifier configuration');
  const client = createPublicClient({ chain: avalancheFuji, transport: http(rpcUrl) });
  return createReleaseVerifier({ client, isKnownVault: vault => vault.toLowerCase() === trustedVault.toLowerCase(), confirmations });
}
