import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';
import { createSettlementVerifier, createReleaseVerifier } from './rpc.js';

const taskId = `0x${'11'.repeat(32)}`;
const vaultAddress = `0x${'22'.repeat(20)}`;
const seller = `0x${'33'.repeat(20)}`;
const payout = `0x${'44'.repeat(20)}`;
const txHash = `0x${'55'.repeat(32)}`;
const quote = { seller, payout, sellerNet: 9000000, platformFee: 500000 };
const event = parseAbiItem('event TaskSettled(bytes32 indexed taskId, address indexed seller, address indexed payout, uint256 sellerNet, uint256 platformFee, uint256 released)');
const log = { address: vaultAddress, topics: encodeEventTopics({ abi: [event], eventName: 'TaskSettled', args: { taskId, seller, payout } }), data: encodeAbiParameters([{type:'uint256'}, {type:'uint256'}, {type:'uint256'}], [9000000n, 500000n, 500000n]) };
const makeClient = ({ chain = 43113, status = 'success', logs = [log], height = 20n } = {}) => ({ getChainId: async () => chain, getTransactionReceipt: async () => ({ status, logs, blockNumber: 20n }), getBlockNumber: async () => height });

test('verifier requires a known Fuji vault, successful confirmed receipt and exact payout event', async () => {
  const input = { vaultAddress, taskId, quote, txHash };
  const verify = (options = {}, isKnownVault = () => true, confirmations = 1) => createSettlementVerifier({ client: makeClient(options), isKnownVault, confirmations });
  assert.equal(await verify()(input), true);
  assert.equal(await verify({}, () => false)(input), false);
  assert.equal(await verify({ chain: 1 })(input), false);
  assert.equal(await verify({ status: 'reverted' })(input), false);
  assert.equal(await verify({}, () => true, 2)(input), false);
  assert.equal(await verify()({ ...input, taskId: `0x${'66'.repeat(32)}` }), false);
  assert.equal(await verify()({ ...input, quote: { ...quote, sellerNet: 8000000 } }), false);
  assert.equal(await verify({ logs: [{ ...log, address: payout }] })(input), false);
});


test('release proof requires the matching task from the trusted vault', async () => {
  const releaseEvent = parseAbiItem('event TaskReleased(bytes32 indexed taskId, uint256 amount)');
  const releaseLog = { address: vaultAddress, topics: encodeEventTopics({ abi: [releaseEvent], eventName: 'TaskReleased', args: { taskId } }), data: encodeAbiParameters([{type:'uint256'}], [10000000n]) };
  const verify = createReleaseVerifier({ client: makeClient({ logs: [releaseLog] }), isKnownVault: () => true });
  assert.equal(await verify({ vaultAddress, taskId, txHash }), true);
  assert.equal(await verify({ vaultAddress, taskId: `0x${'88'.repeat(32)}`, txHash }), false);
  assert.equal(await verify({ vaultAddress: payout, taskId, txHash }), false);
  const untrusted = createReleaseVerifier({ client: makeClient({ logs: [releaseLog] }), isKnownVault: () => false });
  assert.equal(await untrusted({ vaultAddress, taskId, txHash }), false);
});
