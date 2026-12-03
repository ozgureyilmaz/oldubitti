import { createPublicClient, http, parseAbi } from 'viem';
import { avalancheFuji } from 'viem/chains';
import deployment from '../hackathon.json' with { type: 'json' };

export const {address:vaultAddress, deployTx} = deployment.deployments.find(entry => entry.name === 'OldubittiVault' && entry.chainId === 43113);
export const usdc = '0x5425890298aed601595a70AB815c96711a31Bc65';
export const network = 'eip155:43113';
export const vaultAbi = parseAbi([
  'function token() view returns (address)',
  'function owner() view returns (address)',
  'function platform() view returns (address)',
  'function availableBalance() view returns (uint256)',
  'function totalReserved() view returns (uint256)',
  'function currentGrantId() view returns (uint256)',
  'function grants(uint256) view returns (address agent, uint256 perTaskCap, uint256 totalLimit, uint256 expiry, uint256 reserved, uint256 spent, bool revoked)',
  'function sellerPayouts(uint256,address) view returns (address)',
  'function tasks(bytes32) view returns (bytes32 termsHash, uint256 grantId, uint256 cap, uint256 expiry, uint8 state)',
  'function reserveTask(bytes32,bytes32,uint256,uint256)',
  'function settleTask(bytes32,(bytes32 taskId,bytes32 termsHash,address seller,address payout,uint256 sellerNet,uint256 platformFee,uint256 expiry),bytes)',
  'function releaseTask(bytes32)',
  'event TaskReserved(bytes32 indexed taskId,uint256 indexed grantId,bytes32 termsHash,uint256 cap,uint256 expiry)',
  'event TaskSettled(bytes32 indexed taskId,address indexed seller,address indexed payout,uint256 sellerNet,uint256 platformFee,uint256 released)',
  'event TaskReleased(bytes32 indexed taskId,uint256 amount)',
]);
export const usdcAbi = parseAbi([
  'function balanceOf(address) view returns (uint256)',
  'function name() view returns (string)',
  'function version() view returns (string)',
  'function decimals() view returns (uint8)',
  'function authorizationState(address,bytes32) view returns (bool)',
  'event Transfer(address indexed from,address indexed to,uint256 value)',
  'event AuthorizationUsed(address indexed authorizer,bytes32 indexed nonce)',
]);
export const client = createPublicClient({chain:avalancheFuji, transport:http(
  'https://api.avax-test.network/ext/bc/C/rpc', {batch:true, timeout:4500, retryCount:0}
)});
export const readVault = (functionName, args, blockNumber) =>
  client.readContract({address:vaultAddress, abi:vaultAbi, functionName, args, blockNumber});
export const readUsdc = (functionName, args, blockNumber) =>
  client.readContract({address:usdc, abi:usdcAbi, functionName, args, blockNumber});

export async function vaultStatus() {
  const [chainId,token,free,reserved,grant] = await Promise.all([
    client.getChainId(), readVault('token'), readVault('availableBalance'), readVault('totalReserved'), readVault('currentGrantId'),
  ]);
  if (chainId !== 43113 || token.toLowerCase() !== usdc.toLowerCase()) throw Error('Fuji vault mismatch');
  return {vaultAddress, chainId, token:usdc, free:Number(free), reserved:Number(reserved), grantId:String(grant)};
}
