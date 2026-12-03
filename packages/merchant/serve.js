import { createMerchantServer } from './index.js';
import { createFujiSettlementVerifier, createFujiReleaseVerifier } from './rpc.js';

export function startFromEnv(sellerId, defaultPort) {
  const { SELLER_PRIVATE_KEY, SELLER_PAYOUT, MERCHANT_TOKEN, DATABASE_PATH, FUJI_RPC_URL, TRUSTED_VAULT, PORT } = process.env;
  if (!SELLER_PRIVATE_KEY || !SELLER_PAYOUT || !MERCHANT_TOKEN || !DATABASE_PATH || !FUJI_RPC_URL || !TRUSTED_VAULT) throw new Error('Set SELLER_PRIVATE_KEY, SELLER_PAYOUT, MERCHANT_TOKEN, DATABASE_PATH, FUJI_RPC_URL and TRUSTED_VAULT');
  const server = createMerchantServer({ sellerId, network: 'fuji-target', privateKey: SELLER_PRIVATE_KEY, payout: SELLER_PAYOUT, dbPath: DATABASE_PATH, bearerToken: MERCHANT_TOKEN, verifySettlement: createFujiSettlementVerifier({ rpcUrl: FUJI_RPC_URL, trustedVault: TRUSTED_VAULT }), verifyRelease: createFujiReleaseVerifier({ rpcUrl: FUJI_RPC_URL, trustedVault: TRUSTED_VAULT }) });
  server.listen(Number(PORT || defaultPort), '127.0.0.1', () => console.log(`Store ${sellerId} listening on ${server.address().port}`));
  return server;
}
