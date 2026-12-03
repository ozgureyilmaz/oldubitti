# 01 · Fuji spending vault

**Goal.** Let a user authorize a bounded task, then let exactly one approved seller receive its proceeds. Inputs are a Fuji-only owner wallet, an agent signer, the test USDC address, two seller signing and payout identities, and a fixed platform recipient. Take token addresses from [Circle's USDC registry](https://developers.circle.com/stablecoins/usdc-contract-addresses) and network settings from [Avalanche Builder Hub](https://build.avax.network/academy/blockchain/x402-payment-infrastructure/04-x402-on-avalanche/02-network-setup).

## Build steps

1. Give the demo buyer an owner-controlled vault address. Protect a funding endpoint with x402 v2 EVM `exact`, setting its payee to that vault. Reconcile the successful funding hash and actual token balance before spending. A standard ERC-20 transfer need not invoke the recipient: compute free funds from the token balance less active reservations. Count a funding hash once in the UI. Use six-decimal integer units throughout. [x402 exact on EVM](https://github.com/x402-foundation/x402/blob/870953dbba57a1675744cad627f415bd76b7fde8/specs/schemes/exact/scheme_exact_evm.md)
2. Configure an expiring agent grant with allowed sellers, a per-task cap, a total spending limit and revocation. Bind each task to its grant and generation. Account for both outstanding reservations and money spent when admitting new tasks. The owner can withdraw only available funds.
3. Define `reserveTask(taskId, termsHash, cap, expiry)`. Store the reservation once, cap it by grant expiry, and expose an event with its ID and amount. Bind the common product requirement to the task and require the same hash in the quote.
4. Define `settleTask(taskId, signedQuote)`. Check sender authority, task state, seller allowlist, seller signature, expiry, terms, amounts, and expected recipients. Bind the signature to Fuji chain ID and this vault. Store the terminal state before token transfers. Both transfers must succeed atomically. Use typed signatures and established token wrappers. [EIP-712](https://eips.ethereum.org/EIPS/eip-712) · [OpenZeppelin ERC-20 utilities](https://docs.openzeppelin.com/contracts/5.x/api/token/erc20)
5. Expose release after expiry or owner revocation, and reject settlement against a released task. Emit the seller net, platform fee and released remainder. Keep codes, prompts and customer identifiers offchain.

## Funding versus settlement

At planning time the facilitator advertised `exact`, `upto` and `batch-settlement` for `eip155:43113`. Discovery is a capability signal. Record an actual transaction separately. Use `exact` once for funding; seller checkout is a vault settlement. A batch channel binds a receiver, so funding independent channels would split the buyer's budget. [Facilitator discovery](https://x402.0xgasless.com/supported) · [Facilitator API](https://docs.0xgasless.com/x402/facilitator-api/) · [x402 EVM batch channels](https://github.com/x402-foundation/x402/blob/870953dbba57a1675744cad627f415bd76b7fde8/specs/schemes/batch-settlement/scheme_batch_settlement_evm.md)

## Acceptance and handoff

Run Foundry tests for concurrent reservations, revoked or expired authority, invalid quote signatures, altered fee or payee, insufficient free balance, duplicate claims, token-transfer failure and expiry release. Exercise both seller outcomes against the same task. Assert that free plus reserved equals the vault balance and that settlement transfers sum to the buyer debit. On Fuji record the contract, ABI, deploy hash, a successful task and its balance reconciliation. Pass those to the engine. A receipt proves a financial state change; the merchant is responsible for the offchain service.
