# oldubitti

give your personal agent a budget and a deadline. oldubitti compares sellers and completes one order with USDC on Avalanche.

[01 home](https://oldubitti.solodot.io/home) · [02 try the demo](https://oldubitti.solodot.io/try) · [03 connect your agent](https://oldubitti.solodot.io/connect) · [04 sell with oldubitti](https://oldubitti.solodot.io/sell) · [05 docs](https://oldubitti.solodot.io/docs) · [06 github](https://github.com/ozgureyilmaz/oldubitti)

## 1. At a glance

| | |
|---|---|
| **Event** | DeFi Hackathon · 4Vision × Team1 Türkiye · 2–5 Dec 2026 · Arkhaus İstanbul |
| **Challenge / track** | Payments & Stablecoins |
| **Short description** | Oldubitti helps personal AI agents complete urgent purchases within a budget and deadline, with one USDC payment per order on Avalanche. |
| **Repository** | [Public GitHub repository](https://github.com/ozgureyilmaz/oldubitti) |
| **Live demo** | [Buyer](https://oldubitti.solodot.io/) · [Hızlı Hat](https://hizli-hat.solodot.workers.dev/) · [Ekonomik Hat](https://ekonomik-hat.solodot.workers.dev/) |
| **Demo video** | [Watch the 2:30 demo on YouTube](https://youtu.be/l7YuMI49M14) |
| **Pitch deck** | [View the pitch deck (PDF)](presentation/oldubitti_demo_pitch.pdf) |
| **Network** | OldubittiVault deployed on Avalanche Fuji (43113). Integration tests use a private Anvil node with the same chain ID. |
| **L1 bonus claimed** | No |
| **Tech stack** | Solidity, Foundry, OpenZeppelin, viem, Cloudflare Workers and Durable Objects, Node.js, SQLite, Next.js and React |
| **Team** | [Özgür Eryılmaz](#14-team) |
| **Status** | Compare two simulated eSIM offers without signing in. Inspect a completed personal-vault purchase and its Fuji transfers in the [60-second walkthrough](#60-second-walkthrough). |

## 2. Event partner technologies

| Partner | Product | Feature | Role |
|---|---|---|---|
| Avalanche | Fuji C-Chain and native test USDC | The public buyer reads the deployed vault. Authorized checkout verifies reservations, payments and releases against Fuji. The seller verifies the settlement event before releasing delivery. | Core to the demo purchase |

**Moving to another EVM chain.** The spending model is portable. A move would require a new vault deployment, USDC configuration and fresh seller signatures bound to the new chain and contract. The seller would also need to adopt that network’s finality policy. A longer wait for finality would delay delivery, because the merchant checks settlement before releasing the code.

Avalanche documents roughly one second for C-Chain consensus finality. This is a network figure. Oldubitti measures the full purchase separately, including quotes, reservation, payment and seller delivery. [Avalanche finality documentation](https://build.avax.network/docs/primary-network/exchange-integration#determining-finality)

**L1 bonus.** The demo runs on Fuji C-Chain.

## 3. Onchain deployments

### 3.1 Contracts

| Chain | Contract | Address | Deployment | Source |
|---|---|---|---|---|
| Avalanche Fuji (43113) | OldubittiVault | [`0x683E7e563e516F28dAD42d4929C89e11E32f4a75`](https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) | [Successful receipt, block 62,035,152](https://testnet.snowtrace.io/tx/0x3534a882a43a739d414d91dc5f3f4499b8c6fd75aa70f11aa37630b96d5a97ad) | [Sourcify exact match](https://repo.sourcify.dev/43113/0x683E7e563e516F28dAD42d4929C89e11E32f4a75) |
| Avalanche Fuji (43113) | OldubittiVault (personal rehearsal) | [`0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21`](https://testnet.snowtrace.io/address/0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21) | [Block 62,084,466](https://testnet.snowtrace.io/tx/0x54dc12b3ce115842c47dcd1ba1356fdb5009955bffb2f3ab4ff7355bae60131c) | [Sourcify exact match](https://repo.sourcify.dev/43113/0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21) |

Both vaults use native Fuji test USDC (`0x5425890298aed601595a70AB815c96711a31Bc65`). The owner is also the platform fee recipient for these rehearsals.

### 3.2 Transactions the demo shows

| Step | Fuji receipt | Verified result |
|---|---|---|
| Agent gas | [Block 62,042,121](https://testnet.snowtrace.io/tx/0xda9ec03ccf2d61063308bfd394e226d4ff189942a7e51430c49b7cd2600f8af3) | The owner's transfer increased the hosted agent's balance by 0.02 test AVAX. |
| Spending grant | [Block 62,042,125](https://testnet.snowtrace.io/tx/0xc8414a13d28cec554792eb18bbe7864ff01868c9c6a43920af0864a84f0dd929) | Grant 1 authorizes the hosted agent and both seller payouts with 10 test USDC per task and 20 total. |
| x402 funding | [Block 62,067,971](https://testnet.snowtrace.io/tx/0xa2c5182bb8d2344ed9b666e521343fc98d2046a946808c10a9fc62a988d5daf4) | Owner authorization consumed. The vault received 20 test USDC. |
| Task reservation | [Block 62,068,413](https://testnet.snowtrace.io/tx/0x594d0928de02f2d71b152ca41ed92aae5096c933d803a972943ca9f0ac73a3c5) | The agent reserved 10 test USDC on grant 1 for task `0xabe63ce0f5d31002f73c97859491b15bd472c2633c113214fef115daf4b32a5b`. |
| Seller settlement | [Block 62,068,416](https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1) | The same task paid 9.00 test USDC to Hızlı Hat and 0.50 to Oldubitti, releasing the unused 0.50. The vault retained 10.50 available with zero reserved. |
| Personal x402 funding | [Block 62,084,493](https://testnet.snowtrace.io/tx/0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc) | An owner authorization deposited 20 test USDC into a separate personal vault. |
| Personal spending grant | [Block 62,085,469](https://testnet.snowtrace.io/tx/0x9bda4769b97d3ef69fc1340bcd25a5878280bb0fc3c6b0011c2df92a6ed091d1) | The owner authorized the signer to spend up to 10 test USDC per task and 20 in total. |
| Personal reservation | [Block 62,085,639](https://testnet.snowtrace.io/tx/0x4c31ff949708994eb23884e75649b4ba9bf611c3819e173b70d8d7239d6635b6) | The personal grant reserved 10 test USDC. |
| Personal settlement | [Block 62,085,647](https://testnet.snowtrace.io/tx/0xab9f0bd9618a4909ac9aeae616b2d6bfc82e8d9a399447640206020e91ee90f5) | The same personal task paid 9.00 to Hızlı Hat and 0.50 to the platform. The vault retained 10.50 test USDC. |
| Direct HTTPS rehearsal reservation | [Block 62,090,063](https://build.avax.network/explorer/fuji/c-chain/tx/0x0f0e83a39660fcbf580cbfbed9e38b930ddcc2269b78fb2db658613e8579fdaa) | A separate Grok Bot rehearsal reserved 10 test USDC in the shared vault. |
| Direct HTTPS rehearsal settlement | [Block 62,090,066](https://build.avax.network/explorer/fuji/c-chain/tx/0xd12eeadd2ed26d12f7e45f14658cf837fef36b1fd1717f200050fdf1c6047781) | Hızlı Hat received 9.00 test USDC and the platform received 0.50. Grok Bot reported delivery about 19 seconds after the instruction. |
| Personal recording take reservation | [Block 62,091,047](https://build.avax.network/explorer/fuji/c-chain/tx/0xf9f312c9d7681e460f14e71b29ec7226dfaef2974cfa15ddfa8cbd84912359ef) | The personal vault reserved 10 test USDC before a seller quote error. |
| Personal recording take settlement | [Block 62,091,107](https://build.avax.network/explorer/fuji/c-chain/tx/0x6810e95eb445ba74a22988c206efbf18ead7a36fc083b407d16e42424ac655f2) | Recovery completed the original task with one settlement: 9.00 test USDC to Hızlı Hat and 0.50 to the platform. |
| Personal single-command reservation | [Block 62,091,517](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) | The personal vault reserved 10 test USDC. |
| Personal single-command settlement | [Block 62,091,523](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5) | The seller received 9.00 test USDC and the platform received 0.50. Grok Bot reported delivery about 27 seconds after the instruction. |

The hosted order in the authorized Grok Bot session reached delivered status. [Rehearsal measurements](live-demo/README.md#hosted-fuji-rehearsal--4-december-2026)

### 3.3 Own Avalanche L1

N/A. The target is Fuji C-Chain.

## 4. Built at the event

- First project commit: 3 December 2026, 18:46:24 Istanbul time.
- Built the vault, grant lifecycle, EIP-712 seller quotes, purchase engine, private mock delivery, buyer page, two merchant services and rehearsal runner.
- Libraries and starter kits include the [4Vision × Team1 Türkiye DeFi Hackathon template](https://github.com/Zireaelst/defi-hackathon-template), [Foundry](https://getfoundry.sh/), [OpenZeppelin Contracts](https://github.com/OpenZeppelin/openzeppelin-contracts), [viem](https://viem.sh/), [Next.js](https://nextjs.org/) and [React](https://react.dev/).
- OpenAI assisted with planning, implementation, tests and browser rehearsal.

## 5. Problem

A traveler who needs mobile data before boarding can ask a personal AI agent for recommendations and still have to compare delivery estimates, open a storefront and complete checkout. Card entry and additional verification can add steps. If the seller stops responding, restarting the purchase can waste time or result in two orders. Our first proposed user needs seven days of data in Germany and has a firm spending limit. Traveler interviews are pending. Other time-sensitive uses to explore include reserving a late-check-in hotel after a flight cancellation, booking a station pickup after the last train is cancelled, and buying a replacement train ticket before a morning meeting.

MPP and x402 give agents a way to make payments programmatically. For a time-sensitive purchase, the full workflow also includes finding the right offer, honoring the buyer's spending authority and getting the delivery back to the user. [MPP overview](https://stripe.com/blog/machine-payments-protocol) · [x402 payment flow](https://docs.cdp.coinbase.com/x402/core-concepts/how-it-works)

## 6. Solution

**Target checkout flow.** Prepare checkout in parallel across sellers. The first checkout-ready offer that meets the buyer’s requirements, budget and deadline advances to one payment. [Checkout flow in the pitch](presentation/demo-video.md)

**Current Fuji demo.**

1. Prepare a buyer-specific vault. The rehearsal starts with 20 test USDC funded via x402, two approved sellers and an expiring agent grant capped at 10 per task and 20 overall.
2. Request at least 5 GB for seven days. After reserving the budget, the engine requests signed quotes in parallel and selects the eligible offer with the shortest estimated delivery time. It uses total price to break ties.
3. The vault settles the purchase in USDC on Avalanche Fuji. With fast C-Chain finality, the winning merchant can release the test code as soon as it verifies the settlement event. An explicit rejection lets the engine try the next seller on the same task. A lost reply triggers a lookup at the original seller, and an unresolved order stays pending. After payment, the engine can recover the original code from the same order.

**What makes it different.** Within the buyer’s budget and deadline, the engine compares delivery times across sellers. When a seller’s reply is lost, it checks the original order before opening another one. The vault allows a single settlement for each task.

**Economics of one order.** The buyer spent **9.50 test USDC** from the personal vault. Hızlı Hat received **9.00** and Oldubitti received **0.50** as its gross platform fee. The proposed pricing splits that fee into a 0.25 buyer fee and a 0.25 seller commission. The pilot will test willingness to pay and measure payment, infrastructure, support and refund costs per delivered order to estimate contribution margin. [Fuji settlement](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5)

## 7. Demo

### 60-second walkthrough

1. **Compare at 10 test USDC.** Open the Germany 5 GB, seven-day eSIM demo and select **Compare offers**. Hızlı Hat costs 9.50 including fees and estimates 3 seconds. Ekonomik Hat costs 8.50 and estimates 8 seconds. Both qualify, and the demo highlights Hızlı Hat for its shorter estimated delivery time. [Open the buyer demo](https://oldubitti.solodot.io/try)
2. **Lower the budget to 9.** Change **Budget limit**. The selection updates to Ekonomik Hat, the only offer within the new budget. Comparing these simulated offers is free.
3. **Inspect the personal-vault receipt.** In one prefunded rehearsal, about 27 seconds elapsed from the buyer’s instruction to Grok Bot’s simulated delivery message. The signer reserved 10 test USDC. The same task settled once, paying 9.00 to Hızlı Hat and 0.50 to the platform. [Fuji settlement](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5) · [Reservation](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) · [Order and timing record](live-demo/README.md#personal-vault-single-command-run--4-december-2026)

![The public buyer demo ranks Hızlı Hat first with a 9.50 test USDC total and a simulated three-second delivery estimate](docs/assets/demo-seller-offers.png)

*An earlier capture of the signed-out buyer demo comparing two simulated eSIM offers under a 10 test USDC budget.*

![The Fuji explorer shows the personal vault’s 9.50 USDC debit and the two corresponding credits](docs/assets/demo-fuji-settlement.png)

*The recorded settlement paid 9.00 test USDC to the seller and 0.50 to Oldubitti.* [Fuji balance changes](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5#execution)

For an independent account, open **Set up spending** with a Fuji browser wallet. Create or reopen a vault, fund it with test USDC, and set the agent, seller, budget and expiry limits. [Personal vault](https://oldubitti.solodot.io/spending) · [Personal agent integration](apps/buyer/public/agents/personal-spending.md)

Run section 11 for a local checkout with disposable test funds. Each fresh browser session has a separate vault. The local scenarios below exercise seller fallback and recovery.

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
| Duplicate or misdirected vault funding | Pin the Fuji chain, native test USDC, owner, verified vault and exact authorized amount. Persist the EIP-3009 authorization before settlement and reconcile its nonce and receipt before permitting any replacement. | Hosted 402 challenge and rejection tests. Verified authorization, transfer and vault balance delta in section 3.2. |
| Decimals | Six-decimal integer accounting end to end. | Exact beneficiary balance deltas in Foundry and HTTP suite |
| Front-running / MEV | Settlement uses a fixed, signed quote and has no AMM price or auction bid. The granted signer submits the transaction, and the vault enforces the signed amounts and approved payout. Transaction ordering can still affect whether a settlement lands before expiry or revocation. | Foundry `testUnauthorizedActors`, `testAlteredFeePayeeAndTermsRejected`, and `testRevocationUnlocksAndBlocksSettlement` |
| Lending, oracle or share inflation | No lending, oracle feed or pooled vault shares. | Single-owner budget accounting |

No independent contract audit or static-analysis report. Use only the canonical test token for the public rehearsal.

**What if the seller stops responding?** In local Anvil trials, the engine recovered the original order in **5/5** cases where the first seller accepted but its reply was lost. In **5/5** separate trials where acceptance remained unknown, the engine kept the task pending. The second seller received zero orders and neither seller received payment. [Local trial results](live-demo/README.md#local-rehearsal--3-december-2026)

On Fuji, a seller quote failed after the personal vault reserved funds. An operator resumed the original task and it settled once. If a seller permanently fails to deliver after payment, the buyer still needs support and an explicit refund policy. [Recovery record](live-demo/README.md#personal-recording-take-recovery--4-december-2026) · [Fuji settlement](https://testnet.snowtrace.io/tx/0x6810e95eb445ba74a22988c206efbf18ead7a36fc083b407d16e42424ac655f2)

## 9. Tech stack

| Layer | Implementation |
|---|---|
| Contracts | Solidity and OpenZeppelin, Foundry tests |
| Frontend | Next.js static export and React |
| Services | Cloudflare Workers, Durable Objects SQLite, viem and local Node.js with node:sqlite |
| Test network | Avalanche Fuji C-Chain and native test USDC. Disposable Anvil for local rehearsal |
| Funding | x402 v2 exact, USDC EIP-3009 and Ultravioleta facilitator |
| Agent integration | Streamable HTTP MCP, WebMCP, public OpenAPI and JS connector, and signed personal-vault merchant requests |

## 10. AI and agents

- **Agent and provider.** xAI’s Grok Bot ran the hosted Fuji rehearsal. Oldubitti integrates with the buyer’s agent and uses deterministic logic to rank offers and settle orders.
- **Agent decisions.** The agent turns the user’s request into purchase terms and chooses when to ask for quotes or submit the authorized request. The engine validates the requirements, then ranks eligible offers by delivery estimate and uses price to break ties. The vault owner funds the vault and sets or revokes the spending grant.
- **Tools and actions.** The public MCP and HTTP connectors can compare offers and inspect Fuji status without credentials. WebMCP exposes `get_quotes` and `get_order`, with `fulfill_purchase` available in authorized rehearsal sessions. The personal-vault flow uses a Fuji signer and time-limited merchant requests.
- **Purchase loop and guardrails.** One user request starts the flow. The engine reserves a capped amount, compares signed quotes, verifies settlement and retrieves delivery. If a reply is lost, it checks the existing order. The vault enforces the agent identity, seller allowlist, per-task and total caps, grant expiry and one settlement per task. The host controls any additional tool approval prompts.

[Connect an agent](https://oldubitti.solodot.io/connect) · [Hosted rehearsal](live-demo/hosted.md) · [Personal spending protocol](apps/buyer/public/agents/personal-spending.md)

## 11. Getting started

Use Node 22.13+ with node:sqlite, pnpm 10.23 and Foundry (forge, anvil). From the repository root:

```sh
git clone https://github.com/ozgureyilmaz/oldubitti.git
cd oldubitti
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
| x402 funding | Verified on Fuji | Owner-signed exact funding settled for both the shared demo and a separate personal vault. |
| Personal spending | Verified on Fuji | A separate owner vault received 20 test USDC, reserved 10 and settled one purchase for 9.50. See section 3.2. |
| Hosting and agent rehearsal | Public HTTPS | Three signed-out entry points. Grok Bot completed the purchase in its own authorized browser session. Dot rehearsal and first-display timing are pending. |

The hosted rehearsal uses one funded vault, a time-limited grant and one purchase per invite. Public visitors have read-only access to chain status and mock offers. The local runner resets its disposable drill on exit. An actual payment with prolonged delivery failure requires support and an explicit refund policy.

**Next three months.** The pilot plan calls for one eSIM supplier and one event organizer, a small group of travelers, and a manual checkout baseline. The pilot would measure time to delivery, completion rate and willingness to pay. [Pilot plan](docs/plans/06-scoring-pilot-and-submission.md)

## 14. Team

| Name | Role | GitHub | Contact |
|---|---|---|---|
| Özgür Eryılmaz | Solo builder | [ozgureyilmaz](https://github.com/ozgureyilmaz) | [@ozgur_ on X](https://x.com/ozgur_) |

## 15. Anything else

[Markdown pitch](presentation/demo-video.md) · [Stage flow and two-minute jury rehearsal](presentation/jury-rehearsal.md)

| Jury question | Answer |
|---|---|
| What runs on Fuji? | Vault creation, funding, authorization, reservation and settlement. The two eSIM stores simulate inventory and delivery. |
| How is a seller chosen? | The Fuji demo compares signed quotes in parallel and advances one offer using estimated delivery. The target flow will pick the first eligible offer to reach checkout readiness. |
| What is the biggest payment risk? | A lost seller reply can make a new order look safe while the first order may already be accepted. The engine checks the original order and switches only after it confirms rejection or cancellation. The vault allows one settlement per task. |
| Who uses this first? | An international traveler who needs mobile data before departure and currently compares and checks out at individual stores. |
| Why Avalanche? | The seller uses the Fuji C-Chain receipt to verify settlement before delivery. Confirmation time is part of the buyer’s wait. |
| How does it make money? | A 9.50 test order pays the seller 9.00 and the platform 0.50. The fee split is a hypothesis for a pilot. |
| What was built during the event? | The vault, purchase engine, two merchant adapters, agent connections and demo UI were built from the event template and open-source libraries. |
| What comes next? | Test real supply and traveler demand through a small pilot with one event organizer. It needs an eSIM supplier, traveler participation and measured fees and delivery time. |

Pilot participation, distribution economics and conversion remain unmeasured. [Rehearsal and pilot plan](docs/plans/06-scoring-pilot-and-submission.md)

## 16. License

[MIT](LICENSE).
