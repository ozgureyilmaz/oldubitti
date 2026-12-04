# Oldubitti

Oldubitti lets a personal AI agent complete an urgent purchase from one instruction. The agent gets quotes in parallel, chooses the shortest estimated delivery within the user's budget, pays in USDC on Avalanche and retrieves the delivery. If a reply goes missing, Oldubitti checks the original order so the buyer can continue without starting over. The demo uses two simulated eSIM merchants.

Give Grok Bot, Muse or Dots a read-only quote request from the [personal agent setup page](https://oldubitti.solodot.io/connect). Other agents can use the [personal agent specification](apps/buyer/public/agents/spec.md), [OpenAPI connector](apps/buyer/public/agents/openapi.json), or [MCP server](packages/agent-mcp/README.md). Invited buyers can use the local MCP connector for capped test checkout.

## 1. At a glance

| | |
|---|---|
| **Event** | DeFi Hackathon · 4Vision × Team1 Türkiye · 2–5 Dec 2026 · Arkhaus İstanbul |
| **Challenge / track** | Payments & Stablecoins |
| **Short description** | Oldubitti lets personal AI agents complete urgent purchases by choosing the fastest eligible delivery within budget and paying in USDC on Avalanche. |
| **Repository** | https://github.com/ozgureyilmaz/oldubitti |
| **Live demo** | [Buyer](https://oldubitti.solodot.io/) · [Hızlı Hat](https://hizli-hat.solodot.workers.dev/) · [Ekonomik Hat](https://ekonomik-hat.solodot.workers.dev/) |
| **Demo video** | Pending recording |
| **Pitch deck** | N/A |
| **Network** | OldubittiVault deployed on Avalanche Fuji (43113). Integration tests use a private Anvil node with the same chain ID. |
| **L1 bonus claimed** | No |
| **Tech stack** | Solidity, Foundry, OpenZeppelin, viem, Cloudflare Workers and Durable Objects, Node.js, SQLite, Next.js and React |
| **Team** | Özgür Eryılmaz |
| **Status** | Public mock offers are live. One hosted eSIM order settled on Fuji and reached test-code delivery. |

## 2. Event partner technologies

| Partner | Product | Feature | Role |
|---|---|---|---|
| Avalanche | Fuji C-Chain and native test USDC | The public buyer reads the deployed vault. Authorized checkout verifies reservations, payments and releases against Fuji. The seller verifies the settlement event before releasing delivery. | Fast payment confirmation on the delivery path |

The vault checks chain ID 43113 at construction. Seller signatures bind chain ID and verifying contract. The spending model uses standard EVM capabilities. No L1 bonus claimed.

Avalanche documents roughly one second for C-Chain consensus finality. This is a network figure. Oldubitti measures the full purchase separately, including quotes, reservation, payment and seller delivery. [Avalanche finality documentation](https://build.avax.network/docs/primary-network/exchange-integration#determining-finality)

## 3. Onchain deployments

### 3.1 Contracts

| Chain | Contract | Address | Deployment | Source |
|---|---|---|---|---|
| Avalanche Fuji (43113) | OldubittiVault | [`0x683E7e563e516F28dAD42d4929C89e11E32f4a75`](https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) | [Successful receipt, block 62,035,152](https://testnet.snowtrace.io/tx/0x3534a882a43a739d414d91dc5f3f4499b8c6fd75aa70f11aa37630b96d5a97ad) | [Sourcify exact match](https://repo.sourcify.dev/43113/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) |

The deployed vault's token is native Fuji test USDC (`0x5425890298aed601595a70AB815c96711a31Bc65`). The owner signed the creation transaction and designated the same account as the platform recipient. The transaction carried zero AVAX and used 1,697,498 gas. After deployment the available balance and grant ID both read zero.

### 3.2 Transactions the demo shows

| Step | Fuji receipt | Verified result |
|---|---|---|
| Agent gas | [Block 62,042,121](https://testnet.snowtrace.io/tx/0xda9ec03ccf2d61063308bfd394e226d4ff189942a7e51430c49b7cd2600f8af3) | The owner's transfer increased the hosted agent's balance by 0.02 test AVAX. |
| Spending grant | [Block 62,042,125](https://testnet.snowtrace.io/tx/0xc8414a13d28cec554792eb18bbe7864ff01868c9c6a43920af0864a84f0dd929) | Grant 1 authorizes the hosted agent and both seller payouts with 10 test USDC per task and 20 total. |
| x402 funding | [Block 62,067,971](https://testnet.snowtrace.io/tx/0xa2c5182bb8d2344ed9b666e521343fc98d2046a946808c10a9fc62a988d5daf4) | Owner authorization consumed. The vault received 20 test USDC. |
| Task reservation | [Block 62,068,413](https://testnet.snowtrace.io/tx/0x594d0928de02f2d71b152ca41ed92aae5096c933d803a972943ca9f0ac73a3c5) | The agent reserved 10 test USDC on grant 1 for task `0xabe63ce0f5d31002f73c97859491b15bd472c2633c113214fef115daf4b32a5b`. |
| Seller settlement | [Block 62,068,416](https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1) | The same task paid 9.00 test USDC to Hızlı Hat and 0.50 to Oldubitti, releasing the unused 0.50. The vault retained 10.50 available with zero reserved. |

The hosted order in the authorized Grok Bot session reached delivered status. [Rehearsal measurements](live-demo/README.md#hosted-fuji-rehearsal--4-december-2026)

### 3.3 Own Avalanche L1

N/A. The target is Fuji C-Chain.

## 4. Built at the event

- First project commit: 3 December 2026, 18:46:24 Istanbul time.
- Built the vault, grant lifecycle, EIP-712 seller quotes, purchase engine, private mock delivery, buyer page, two merchant services and rehearsal runner.
- Libraries and starter: 4Vision × Team1 Türkiye DeFi Hackathon template, Foundry, OpenZeppelin Contracts, viem, Next.js and React.
- OpenAI assisted with planning, implementation, tests and browser rehearsal.

## 5. Problem

A traveler who needs mobile data before boarding can ask a personal AI agent for recommendations and still have to compare delivery estimates, open a storefront and complete checkout. Card entry and additional verification can add steps. If the seller stops responding, restarting the purchase can waste time or result in two orders. Our first proposed user needs seven days of data in Germany and has a firm spending limit. Traveler interviews are pending.

MPP and x402 give agents a way to make payments programmatically. For a time-sensitive purchase, the full workflow also includes finding the right offer, honoring the buyer's spending authority and getting the delivery back to the user. [MPP overview](https://stripe.com/blog/machine-payments-protocol) · [x402 payment flow](https://docs.cdp.coinbase.com/x402/core-concepts/how-it-works)

## 6. Solution

1. Prepare a buyer-specific vault. The rehearsal starts with 20 test USDC funded via x402, two approved sellers and a one-hour agent grant capped at 10 per task and 20 overall.
2. Request at least 5 GB for seven days. After reserving the budget, the engine requests signed quotes in parallel and selects the eligible offer with the shortest estimated delivery time. It uses total price to break ties.
3. The vault settles the purchase in USDC on Avalanche Fuji. With fast C-Chain finality, the winning merchant can release the test code as soon as it verifies the settlement event. An explicit rejection lets the engine try the next seller on the same task. A lost reply triggers a lookup at the original seller, and an unresolved order stays pending. After payment, the engine can recover the original code from the same order.

For A, the buyer pays 9.50, of which 9.00 reaches the seller and 0.50 reaches the platform. The proposed 0.25 buyer fee and 0.25 seller commission are pricing hypotheses. Operating costs and demand are unmeasured.

## 7. Demo

Run the commands in section 11. Open the buyer URL printed by the runner. Choose the Germany eSIM example, prepare the vault, select a cap and confirm the task. Editing the request can produce a seller-specific refusal. Reload the receipt to retrieve the same code. Each fresh browser session has a separate vault. The two merchant URLs expose counts and reconciled proceeds.

On the public buyer page, choose the Germany eSIM example or enter a product or service request. Public sessions can compare mock offers and inspect the contract state. Each invited agent session can recover its own purchase. The hosted flow uses the single Fuji vault listed in section 3.1. [Hosted rehearsal](live-demo/hosted.md)

| Cap / scenario | Local result |
|---|---|
| 10 / normal | A wins. Free balance 10.50, reserved 0. |
| 9 / normal | B wins at 8.50. |
| 10 / A rejects | B delivers the only order accepted. |
| 10 / A loses its acceptance reply | A delivers its original order. B receives zero. |
| 10 / A's status stays unknown | Original task remains pending. B receives no order and nobody receives funds. |
| 10 / missing delivery reply | Resume the paid task to obtain its original code. |
| 8 / no eligible offer | No settlement. Background reconciliation releases the reserved funds at expiry. |

The pilot target is **30–60 seconds from the buyer's instruction to the displayed test eSIM code** with a pre-funded vault and an active spending grant. The hosted rehearsal took 11.543 s from task creation to recorded delivery. Grok Bot's session-ready message and its delivery report were approximately 68 s apart. The first browser appearance of the code and a comparable manual checkout remain unmeasured. Seller delivery estimates are simulated. [Measurement plan and rehearsal results](live-demo/README.md#after-each-rehearsal)

## 8. Architecture

```mermaid
flowchart LR
    UI[Buyer HTTPS API and WebMCP] --> E[Purchase engine]
    E <--> D[(Vault Durable Object SQLite)]
    E <--> A[Store A mock merchant]
    E <--> B[Store B mock merchant]
    A <--> DA[(A orders)]
    B <--> DB[(B orders)]
    E --> V[OldubittiVault]
    O[Owner wallet] --> X[x402 v2 exact facilitator]
    X -->|Fuji test USDC funding| V
    V --> P[Winning seller and platform]
    A -->|Verify event| V
    B -->|Verify event| V
```

| Component | Responsibility |
|---|---|
| Buyer | Session-bound tools and UI share one HTTP API. A request ID survives refresh. |
| Engine | Persist intent and signed transaction hashes in a vault Durable Object. Pin unresolved attempts and reconcile them on retry and through durable alarms. |
| Merchants | Separate signers, payout wallets, durable databases and non-activating codes. Public pages display aggregate counts. |
| Vault | Bind the reservation to one grant and terms hash. Close it before paying the winning seller and fixed platform address. |
| Funding | The owner authorizes one exact Fuji USDC transfer to the buyer vault with x402 v2. The API checks the authorization event, transfer and vault balance delta. |

### 8.1 Security and risks

| Path / risk | Handling | Evidence |
|---|---|---|
| Reserve more than available or granted | Account for simultaneous reservations and previous spend. | Foundry concurrent reservation, balance and grant limit tests |
| Replay or modify settlement | One-way task state, expiring EIP-712 offer, seller/payout binding, per-vault domain. | Foundry duplicate, wrong domain and altered quote tests |
| Partial payout or reentrancy | Set terminal state first, use a reentrancy guard and atomic SafeERC20 transfers. | First and second transfer failure rollback tests |
| Withdraw reserved funds | Owner-only withdrawal bounded by token balance minus all reservations. | Withdrawal and unauthorized actor tests |
| Release a live task or settle a revoked grant | Release after expiry or revocation. A grant generation change invalidates old authority. | Release timing, expiry and generation tests |
| Invalid quote or stale price | Check both seller identity and signature, product constraints, safe integer amounts, deadline and budget. | Seller client validation and engine eligibility tests |
| Duplicate order / lost delivery | Persist intent, attempt and merchant allocation, compare task-scoped payment before disclosing the code. | Concurrency, restart and HTTP integration tests |
| Private delivery exposure | HTTP-only session cookie and buyer-scoped order lookup. Merchant dashboard shows aggregates. | Cross-buyer reads and cross-origin purchase rejection |
| Duplicate or misdirected vault funding | Pin the Fuji chain, native test USDC, owner, vault and 20 USDC amount. Persist the EIP-3009 authorization before settlement and reconcile its nonce and receipt before permitting any replacement. | Hosted 402 challenge and rejection tests. Verified authorization, transfer and vault balance delta in section 3.2. |
| Decimals | Six-decimal integer accounting end to end. | Exact beneficiary balance deltas in Foundry and HTTP suite |
| Lending, oracle or share inflation | No lending, oracle feed or pooled vault shares. | Single-owner budget accounting |

No independent contract audit or static-analysis report. Use only the canonical test token for the public rehearsal.

## 9. Tech stack

| Layer | Implementation |
|---|---|
| Contracts | Solidity and OpenZeppelin, Foundry tests |
| Frontend | Next.js static export and React |
| Services | Cloudflare Workers, Durable Objects SQLite, viem and local Node.js with node:sqlite |
| Test network | Avalanche Fuji C-Chain and native test USDC. Disposable Anvil for local rehearsal |
| Funding | x402 v2 exact, USDC EIP-3009 and Ultravioleta facilitator |
| Agent integration | WebMCP on the buyer page; the backend deterministically chooses an eligible seller |

## 10. AI and agents

The engine ranks by ETA and price after its product adapter validates every mandatory condition. The vault verifies a seller signature over the complete request hash. A synthetic document service exercises the same fallback and delivery logic in a test. The only runnable merchants supply simulated eSIMs.

The page exposes `get_quotes` and `get_order` to browsers with WebMCP. The `fulfill_purchase` tool is available in authorized rehearsal sessions. Tool calls and button clicks use the session-bound HTTP service. The host controls any additional tool approval prompts. The Dot and Grok Bot rehearsal sessions have separate expiring credentials and order records. [Hosted rehearsal](live-demo/hosted.md)

## 11. Getting started

Use Node 22.13+ with node:sqlite, pnpm 10.23 and Foundry (forge, anvil). From the repository root:

```sh
pnpm install --frozen-lockfile
npm ci --prefix contracts
pnpm build
pnpm test
pnpm demo
```

Open the printed loopback URL. Setup and purchase use a new disposable local blockchain. No user wallet is needed. The complete runner resets the chain and sessions on exit. The individual services persist their own records on disk during a run. The production-target setup uses a user-controlled signer. [Fuji preparation and signing](live-demo/fuji.md)

The local runner generates disposable credentials. For standalone merchants each service needs its own settings. [Merchant launch instructions](packages/merchant/README.md)

The hosted Worker commands, secrets and private signature steps are in the [hosted rehearsal guide](live-demo/hosted.md).

| Variable | Scope |
|---|---|
| FUJI_RPC_URL | Fuji endpoint for the standalone merchant verifier |
| TRUSTED_VAULT | Verified Fuji contract address trusted by that merchant |
| DATABASE_PATH | Merchant's private persistent SQLite file |
| SELLER_PRIVATE_KEY | Test-only quote signer, kept in the merchant process |
| SELLER_PAYOUT | Authorized public payout address for this merchant |
| MERCHANT_TOKEN | Separate backend credential per merchant |
| PORT | Optional standalone merchant port |

## 12. Project structure

```text
apps/buyer/           Buyer page and WebMCP tools
apps/store-{a,b}/     Standalone merchant entry points
packages/protocol/    Common requirements hash and typed quote
packages/engine/      Durable purchase state and tests
packages/merchant/    Merchant HTTP service, settlement verifier and tests
contracts/            Vault and Foundry tests
demo/                 Local chain, session server and integration tests
hosted/               Cloudflare buyer and merchant Workers, durable SQLite and Fuji funding
scripts/              Read-only Fuji checks and unsigned transaction preparation
```

## 13. What works, what does not

| Feature | Status | Evidence or limitation |
|---|---|---|
| Reservation, single settlement, split and release | Verified on Fuji | The hosted rehearsal settled once using native Fuji test USDC. Anvil tests cover additional cases. |
| Seller fallback, ambiguous acceptance and delivery recovery | Working locally | HTTP suite checks all three outcomes against balances |
| eSIM offers, ETA, inventory and codes | Mock | Independent simulated merchants. Codes do not activate service. |
| Buyer site tools | Local rehearsal | Current generic schema exercised through Chrome’s native WebMCP registry on local Anvil, including lost acceptance, duplicate invocation and a read-only order lookup. An earlier eSIM-specific version also ran in the ChatGPT in-app browser. The current Dot-to-Fuji flow awaits rehearsal. |
| Fuji | Vault deployed and verified | Successful creation, agent gas and spending grant receipts. The vault source is verified. Funding, reservation and settlement are linked in section 3.2. |
| x402 funding | Verified on Fuji | The authorized endpoint advertises exact Fuji USDC and the deployed vault. Owner-signed funding settled in block 62,067,971. |
| Hosting and agent rehearsal | Public HTTPS | Three signed-out entry points. Grok Bot completed the purchase in its own authorized browser session. Dot rehearsal and first-display timing are pending. |

The hosted rehearsal uses one funded vault, a time-limited grant and one purchase per invite. Public visitors have read-only access to chain status and mock offers. The local runner resets its disposable drill on exit. An actual payment with prolonged delivery failure requires support and an explicit refund policy.

## 14. Team

| Name | Role | GitHub |
|---|---|---|
| Özgür Eryılmaz | Solo builder | [ozgureyilmaz](https://github.com/ozgureyilmaz) |

## 15. Anything else

Pilot participation, distribution economics and conversion remain unmeasured. [Rehearsal and pilot plan](docs/plans/06-scoring-pilot-and-submission.md)

## 16. License

[MIT](LICENSE).
