# Oldubitti

Oldubitti coordinates a bounded purchase of a product or service across independent sellers. Each intent binds a category, description, mandatory constraints and optional delivery limit. Two simulated eSIM merchants provide the stage example. When a seller goes silent, knowing whether it accepted the order matters more than finding the next offer.

## 1. At a glance

| | |
|---|---|
| **Event** | DeFi Hackathon · 4Vision × Team1 Türkiye · 2–5 Dec 2026 · Arkhaus İstanbul |
| **Challenge / track** | Payments & Stablecoins |
| **Short description** | One bounded purchase of a product or service, recoverable across a lost merchant reply or delivery response. |
| **Repository** | https://github.com/ozgureyilmaz/oldubitti |
| **Live demo** | Local rehearsal available. Public deployment pending. |
| **Demo video** | Pending recording |
| **Pitch deck** | N/A |
| **Network** | OldubittiVault deployed on Avalanche Fuji (43113). Integration tests use a private Anvil node with the same chain ID. |
| **L1 bonus claimed** | No |
| **Tech stack** | Solidity, Foundry, OpenZeppelin, viem, Node.js, SQLite, Next.js and React |
| **Team** | Özgür Eryılmaz |
| **Status** | Local end-to-end purchase and delivery verified |

## 2. Event partner technologies

| Partner | Product | Feature | Role |
|---|---|---|---|
| Avalanche | Fuji C-Chain RPC | The preparation tool checks network identity, the canonical Fuji USDC contract and gas/token balances. The deployment receipt and vault configuration are verified on Fuji. | Onchain settlement target |

The vault checks chain ID 43113 at construction. Seller signatures bind chain ID and verifying contract. The spending model uses standard EVM capabilities. No L1 bonus claimed.

## 3. Onchain deployments

### 3.1 Contracts

| Chain | Contract | Address | Deployment | Source |
|---|---|---|---|---|
| Avalanche Fuji (43113) | OldubittiVault | [`0x683E7e563e516F28dAD42d4929C89e11E32f4a75`](https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) | [Successful receipt, block 62,035,152](https://testnet.snowtrace.io/tx/0x3534a882a43a739d414d91dc5f3f4499b8c6fd75aa70f11aa37630b96d5a97ad) | [Sourcify exact match](https://repo.sourcify.dev/43113/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) |

The deployed vault's token is native Fuji test USDC (`0x5425890298aed601595a70AB815c96711a31Bc65`). The owner signed the creation transaction and designated the same account as the platform recipient. The transaction carried zero AVAX and used 1,697,498 gas. After deployment the available balance and grant ID both read zero.

### 3.2 Transactions the demo shows

The public receipt above covers contract creation. A Fuji purchase and its settlement receipt are pending. Every local drill checks EVM logs and token balances. The local hashes belong only to that drill.

### 3.3 Own Avalanche L1

N/A. The target is Fuji C-Chain.

## 4. Built at the event

- First project commit: 3 December 2026, 18:46:24 Istanbul time.
- Built the vault, grant lifecycle, EIP-712 seller quotes, purchase engine, private mock delivery, buyer page, two merchant services and rehearsal runner.
- Libraries and starter: 4Vision × Team1 Türkiye DeFi Hackathon template, Foundry, OpenZeppelin Contracts, viem, Next.js and React.
- OpenAI assisted with planning, implementation, tests and browser rehearsal.

## 5. Problem

A traveler buying mobile data before a flight can retry when checkout stalls. If the seller already reserved the plan, switching immediately can buy two plans. Our first proposed user needs seven days of data in Germany with a firm spending limit. Traveler interviews are pending.

## 6. Solution

1. Prepare a buyer-specific vault. The rehearsal starts with 20 test USDC, two approved sellers and a one-hour agent grant capped at 10 per task and 20 overall.
2. Request at least 5 GB for seven days. The engine reserves the task budget once and compares signed offers by eligibility, estimated speed and total price.
3. An explicit rejection permits fallback. A missing acknowledgment triggers a lookup at the original seller. An unresolved order stays pending. The merchant delivers its original non-activating code after verifying the vault's settlement log.

For A, the buyer pays 9.50, of which 9.00 reaches the seller and 0.50 reaches the platform. The proposed 0.25 buyer fee and 0.25 seller commission are pricing hypotheses. Operating costs and demand are unmeasured.

## 7. Demo

Run the commands in section 11. Open the buyer URL printed by the runner. Choose the Germany eSIM example, prepare the vault, select a cap and confirm the task. Editing the request can produce a seller-specific refusal. Reload the receipt to retrieve the same code. Each fresh browser session has a separate vault. The two merchant URLs expose counts and reconciled proceeds.

| Cap / scenario | Local result |
|---|---|
| 10 / normal | A wins. Free balance 10.50, reserved 0. |
| 9 / normal | B wins at 8.50. |
| 10 / A rejects | B delivers the only order accepted. |
| 10 / A loses its acceptance reply | A delivers its original order. B receives zero. |
| 10 / A's status stays unknown | Original task remains pending. B receives no order and nobody receives funds. |
| 10 / missing delivery reply | Resume the paid task to obtain its original code. |
| 8 / no eligible offer | No settlement. Background reconciliation releases the reserved funds at expiry. |

The browser timeline measures the purchase request to displayed code. The integration suite separately times the local HTTP purchase through delivery. Seller ETA is simulated. Public-chain confirmation, platform confirmation and natural-language agent latency require a live trial.

## 8. Architecture

```mermaid
flowchart LR
    UI[Buyer browser or site tool] --> E[Purchase engine]
    E <--> D[(Buyer task SQLite)]
    E <--> A[Store A HTTP]
    E <--> B[Store B HTTP]
    A <--> DA[(A orders)]
    B <--> DB[(B orders)]
    E --> V[OldubittiVault]
    V --> P[Winning seller and platform]
    A -->|Verify event| V
    B -->|Verify event| V
```

| Component | Responsibility |
|---|---|
| Buyer | Session-bound tools and UI share one HTTP API. A request ID survives refresh. |
| Engine | Persist buyer intent before external writes, pin an unresolved attempt, reconcile settlement and retry delivery. |
| Merchants | Separate signers, authenticated APIs, payout wallets, databases and non-activating codes. |
| Vault | Bind the reservation to one grant and terms hash. Close it before paying the winning seller and fixed platform address. |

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
| Decimals | Six-decimal integer accounting end to end. | Exact beneficiary balance deltas in Foundry and HTTP suite |
| Lending, oracle or share inflation | No lending, oracle feed or pooled vault shares. | Single-owner budget accounting |

No independent contract audit or static-analysis report. Use only the canonical test token for the public rehearsal.

## 9. Tech stack

| Layer | Implementation |
|---|---|
| Contracts | Solidity and OpenZeppelin, Foundry tests |
| Frontend | Next.js static export and React |
| Services | Node.js ESM, node:sqlite and viem |
| Test network | Local Anvil. Read-only Fuji checks and unsigned transaction preparation |
| Agent integration | WebMCP on the buyer page; the backend deterministically chooses an eligible seller |

## 10. AI and agents

The engine ranks by ETA and price after its product adapter validates every mandatory condition. The vault verifies a seller signature over the complete request hash. A synthetic document service exercises the same fallback and delivery logic in a test. The only runnable merchants supply simulated eSIMs.

The page exposes `get_quotes`, `fulfill_purchase` and `get_order`. Tool calls and button clicks use the session-bound HTTP service. The purchase tool uses the preconfigured cap and approved sellers. The hosting platform controls its own prompts. Local tool rehearsal is distinct from a natural-language Dot-to-Fuji trial. Grokbot rehearsal is pending.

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
scripts/              Read-only Fuji checks and unsigned transaction preparation
```

## 13. What works, what does not

| Feature | Status | Evidence or limitation |
|---|---|---|
| Reservation, single settlement, split and release | Working locally | Real contract execution on Anvil using a mock ERC-20 |
| Seller fallback, ambiguous acceptance and delivery recovery | Working locally | HTTP suite checks all three outcomes against balances |
| eSIM offers, ETA, inventory and codes | Mock | Independent simulated merchants. Codes do not activate service. |
| Buyer site tools | Local rehearsal | Current generic schema exercised through Chrome’s native WebMCP registry on local Anvil, including lost acceptance, duplicate invocation and a read-only order lookup. An earlier eSIM-specific version also ran in the ChatGPT in-app browser. The current Dot-to-Fuji flow awaits rehearsal. |
| Fuji | Vault deployed and verified | Successful creation receipt and exact source match. Funding, grant and purchase receipts pending. |
| x402 funding | Planned | Local fixture mints test tokens; unsigned Fuji funding uses a direct transfer. |
| Hosting and agent rehearsal | Pending | No stable public URLs or verified Dot/Grokbot-to-Fuji purchase yet. |

SQLite and process ownership currently target a single host. Multi-replica operation needs a shared transactional store and recoverable worker claims. The local runner's session routing is ephemeral. Public judging requires durable session-to-vault binding, a bounded treasury, HTTPS and persistent service storage. An actual payment with prolonged delivery failure requires support and an explicit refund policy.

## 14. Team

| Name | Role | GitHub |
|---|---|---|
| Özgür Eryılmaz | Solo builder | [ozgureyilmaz](https://github.com/ozgureyilmaz) |

## 15. Anything else

Pilot participation, distribution economics and conversion remain unmeasured. [Rehearsal and pilot plan](docs/plans/06-scoring-pilot-and-submission.md)

## 16. License

[MIT](LICENSE).
