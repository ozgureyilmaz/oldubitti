# Using a personal spending grant on Fuji

Set up an owner-controlled vault at https://oldubitti.solodot.io/spending. The owner funds it with test USDC, then authorizes the public address of an agent signer, its approved seller/payout pairs, per-task and total limits and expiry. The agent pays gas for its own vault writes in Fuji test AVAX. Keep the signer in the agent's wallet or local signing tool. Public quotes and the shared invited rehearsal remain separate.

## Signing a merchant request

POST JSON to https://oldubitti.solodot.io/api/personal-seller. The fields are owner, vault, seller ("A" or "B"), action, expires (Unix seconds, at most 300 seconds ahead), body and signature. The following snippet uses viem and an existing user-controlled agent signer. Pass the exact same body key order when signing and sending. The resource returns the merchant operation result.

```js
const message = ['Oldubitti personal seller v1', 'https://oldubitti.solodot.io', '43113',
  owner.toLowerCase(), vault.toLowerCase(), seller, action, String(expires),
  keccak256(stringToHex(JSON.stringify(body)))].join('\n');
const signature = await agent.signMessage({ message });
const response = await fetch('https://oldubitti.solodot.io/api/personal-seller', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ owner, vault, seller, action, expires, body, signature })
});
```

1. Read public previews and obtain the user's purchase decision. Connect to chain 43113. Read the vault's current grant, remaining allowance, grant expiry, available funds and seller payouts. Generate and persist a single task ID for this intent.
2. Call reserveTask with task ID, canonical requirements hash, cap and expiry. Use hashTerms from packages/protocol and the vault contract ABI. Confirm the receipt. Replay the original intent by reading the same task.
3. Request signed quotes from both sellers with action quote and body {taskId, requirements}. Select an eligible quote and call reserve with {taskId, quote}. If the reply is lost, call status with {taskId} against the same seller. Switch only after a definitive rejection. Store the accepted orderId.
4. Verify the quote's task, requirements, signer, payout, expiry and fee-inclusive total. Submit settleTask(taskId, quoteTypedData(vault,quote).message, quote.signature) from the agent wallet. Confirm Fuji receipt success and the matching TaskSettled event. Reconcile the existing transaction before retrying.
5. Call deliver with {taskId, orderId, txHash}. Only the task's agent can retrieve the private test delivery. After a lost response, repeat that request against the same order. For an expired/revoked unpaid task call releaseTask, confirm TaskReleased, then call expire with {taskId, txHash} to release the merchant hold.

These calls use the agent's personal Fuji grant. The public read-only MCP and shared demo invitation use their own access paths. The two demo merchants supply simulated mobile data.
