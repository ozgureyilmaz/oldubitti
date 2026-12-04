import { zeroAddress } from 'viem';
import { expectedVaultCode, PLATFORM } from '../apps/buyer/app/spending/vault.mjs';
import { client, usdc, vaultAbi, vaultAddress } from './fuji.js';
import { equalAddress } from './x402.js';

export async function validatePersonalVault({vault, owner, blockNumber}, rpc = client) {
  if (equalAddress(vault,vaultAddress) || equalAddress(vault,zeroAddress) || equalAddress(owner,zeroAddress)) return false;
  const [chainId,code] = await Promise.all([rpc.getChainId(),rpc.getCode({address:vault,blockNumber})]);
  // The browser deployment and server reconstruct the same artifact, including
  // every owner, token, platform and EIP-712 immutable slot.
  if (chainId !== 43113 || !equalAddress(code,expectedVaultCode(vault,owner))) return false;
  const read = functionName => rpc.readContract({address:vault,abi:vaultAbi,functionName,blockNumber});
  const [onchainOwner,token,platform] = await Promise.all(['owner','token','platform'].map(read));
  return equalAddress(onchainOwner,owner) && equalAddress(token,usdc) && equalAddress(platform,PLATFORM);
}
