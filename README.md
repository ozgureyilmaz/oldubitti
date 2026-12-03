# Oldubitti

**Oldubitti helps personal AI agents buy time-sensitive goods and services from multiple sellers within a user-defined budget on Avalanche.**

<!-- Optional: a logo or a hero screenshot. Put images in docs/assets/. -->
<!-- ![Screenshot](docs/assets/hero.png) -->

---

## 1. At a glance

<!-- The jury reads this table first. Every row is required unless it says optional. Use full URLs. -->

| | |
|---|---|
| **Event** | DeFi Hackathon · 4Vision × Team1 Türkiye · 2–5 Dec 2026 · Arkhaus İstanbul |
| **Challenge / track** | Payments & Stablecoins |
| **Short description** | The planned Fuji demo uses two eSIM sellers. A funded task can pay one seller within the spending limit and record the platform fee onchain. |
| **Repository** | https://github.com/ozgureyilmaz/oldubitti |
| **Live demo** | Pending deployment |
| **Demo video** | Pending recording |
| **Pitch deck** | N/A |
| **Network** | Avalanche Fuji (43113) |
| **L1 bonus claimed** | No |
| **Tech stack** | Planned: Solidity, Foundry, TypeScript, Next.js and viem |
| **Team** | Özgür Eryılmaz |
| **Status** | Project setup and design |

## 2. Event partner technologies

<!--
Avalanche is the partner of this event, and Avalanche Integration is 20% of
the score. Describe the feature that relies on it, not just "we deployed on
Avalanche". A project that would work the same on any EVM chain scores in the
middle; that is fine if it is true. DT Cloud and Boundless support the event;
list them if you used them.
-->

**Partner(s) of this event:** Avalanche (main). DT Cloud and Boundless (supporters).

**Did you use the partner's products?** TODO: Yes / No. If no, one line on why.

**What Avalanche does in this product:** TODO: the feature that relies on it.

**What you would lose on another EVM chain:** TODO: one or two concrete points, or "Nothing specific; we chose it because …".

| Partner | Product | What it does in your project | How central is it? |
|---|---|---|---|
| Avalanche | TODO: e.g. C-Chain, own L1, ICM, ICTT, Builder Console, Avalanche MCP | TODO: the feature that relies on it | TODO: Core (the project does not work without it) / Supporting / Minor |
| TODO | TODO | TODO | TODO |

**Bonus tasks attempted:** TODO: "L1 bonus" (details in section 3.3), or "None".

## 3. Onchain deployments

<!--
Every contract the product uses and every transaction the demo shows, also
listed in hackathon.json. scripts/check-submission.mjs checks each address for
code, each deploy transaction for its date, each demo transaction for success,
and the explorer for verified source. If your project deploys nothing, write
"N/A" and one line on why (expect a low Avalanche Integration score).
-->

### 3.1 Contracts

| Network | Contract / purpose | Address | Explorer link | Verified source |
|---|---|---|---|---|
| TODO: e.g. Avalanche Fuji | TODO | `0x…` | TODO | TODO: Yes / No |

### 3.2 Transactions the demo shows

| What happens | Network | Explorer link |
|---|---|---|
| TODO: e.g. user deposits 100 USDC into the vault | TODO | TODO |

### 3.3 Own Avalanche L1

<!-- Only if you claim the L1 bonus. Otherwise write "N/A: we run on C-Chain." -->

| | |
|---|---|
| **Name / chain ID** | TODO |
| **RPC URL** | TODO: must stay reachable through judging |
| **Explorer** | TODO |
| **Gas token, validators, allowlists** | TODO |
| **Why not C-Chain** | TODO: the technical reason (own gas token, permissioned access, compliance, fee model, custom VM) |

## 4. Built at the event

<!--
The project starts at kickoff (2 Dec 2026, 19:00 Istanbul). Code written
before kickoff and existing projects are not accepted; the oldest project
commit and every deployment must be after kickoff, and the judge tool checks.
An idea you had earlier is fine. Open-source libraries, frameworks and
starter kits are fine; list them. AI use is unlimited; say how you used it.
-->

- **First commit of the project:** TODO: date and time, with timezone (after kickoff)
- **Open-source libraries / starter kits:** [4Vision × Team1 Türkiye DeFi Hackathon template](https://github.com/Zireaelst/defi-hackathon-template).
- **How you used AI:** OpenAI assisted with product planning and repository setup.

---

## 5. Problem

TODO: Who has this problem, how they deal with it today, and why that is not good enough. Concrete beats general: one real scenario is better than three abstract claims.

## 6. Solution

TODO: What you built and how it solves the problem. Describe the user's path through the product step by step.

1. TODO: The user does …
2. TODO: The contract / system does …
3. TODO: The result is …

**What makes it different:** TODO: one or two points that set this apart from existing protocols.

**Business model:** TODO: who pays, for what, how much.

## 7. Demo

<!-- Screenshots or GIFs of the real product. Put the files in docs/assets/. -->

TODO: Screenshots of the key screens.

<!-- ![Main screen](docs/assets/screenshot-1.png) -->

**How to try it:** TODO: "do X - see Y" steps a judge can finish in under two minutes, plus any test wallet, faucet link or sample input they need. Never put real secrets or private keys here.

## 8. Architecture

**Planned hackathon demo.** One traveler request reaches two mock eSIM stores. Dot and the jury browser use the same purchase engine. The buyer funds a personal vault before shopping.

```mermaid
flowchart TB
    Buyer["Traveler"] -->|"Purchase request"| Dot["Dot personal agent"]
    Buyer -->|"Try the same task"| UI["Jury browser"]
    Dot -->|"Site tool"| Engine["Oldubitti purchase engine"]
    UI --> Engine
    Engine <-->|"Task and order state"| DB[("PostgreSQL")]
    Engine <-->|"Quote, reserve, status, deliver"| A["Store A: fast"]
    Engine <-->|"Quote, reserve, status, deliver"| B["Store B: economical"]
    Wallet["Buyer wallet"] -->|"Fund once via x402 exact"| Vault["OldubittiVault on Fuji"]
    Engine -->|"Reserve budget and settle winning quote"| Vault
    Vault -->|"Net test USDC"| Seller["Winning seller wallet"]
    Vault -->|"Fee in test USDC"| Platform["Oldubitti wallet"]
```

The engine compares both quotes and tracks the winning reservation until it can return the code to the buyer. The vault checks the spending grant and signed quote, pays one seller and the platform, and releases unused funds. Each seller holds its own inventory and delivery records. The test code stays offchain.

Follow the [successful purchase](docs/plans/02-oldubitti-purchase-engine.md#successful-purchase) and [seller recovery](docs/plans/02-oldubitti-purchase-engine.md#seller-recovery) sequences for the order of calls. The [vault plan](docs/plans/01-oldubitti-vault.md) specifies the onchain checks.

### 8.1 Security and risks

<!--
Technical Execution & Security is 25% of the score. For each risk: does it
apply, how is it handled, which test covers it. "N/A" plus a reason is a
valid answer; an empty row is not.
-->

| Risk | Applies? | How it is handled | Test |
|---|---|---|---|
| Reentrancy | TODO | TODO | TODO |
| Oracle manipulation / stale prices | TODO | TODO | TODO |
| Liquidation / insolvency / bad debt | TODO | TODO | TODO |
| Access control (admin, upgrade, pause) | TODO | TODO | TODO |
| Decimals and rounding | TODO | TODO | TODO |
| Front-running / MEV | TODO | TODO | TODO |
| First-depositor / share inflation (vaults) | TODO | TODO | TODO |

**Static analysis:** TODO: e.g. `slither .` results, or "Not run".

## 9. Tech stack

| Layer | Technology | Why this choice |
|---|---|---|
| Contracts | TODO: e.g. Solidity, Foundry, OpenZeppelin | TODO |
| Frontend | TODO | TODO |
| Backend / indexing | TODO | TODO |
| Oracles / data | TODO | TODO |
| AI / ML | TODO: model, provider, framework, or "N/A" | TODO |
| Blockchain | TODO: network, language, tooling | TODO |

## 10. AI and agents

<!-- If your project has no AI component, write "N/A". -->

- **Model(s) and provider:** TODO
- **What the AI decides on its own:** TODO: which decisions the agent takes without a human, and which still need one.
- **Tools / onchain actions available to the agent:** TODO, with their limits (spending caps, allowlists, session keys).
- **Agent loop:** TODO: how it observes, decides and acts, and how often.
- **Guardrails:** TODO: limits, validations, human approval steps, what happens when the model is wrong.

## 11. Getting started

<!--
Never put real API keys, private keys, seed phrases or passwords anywhere in
this repo. Name the services someone needs an account for; they bring their own.
-->

**Prerequisites:** TODO: runtimes and versions (e.g. Node.js 22+, Foundry), and a wallet with Fuji test AVAX from https://build.avax.network/console/primary-network/faucet.

```bash
git clone TODO: your repo URL
cd TODO: repo folder
cp .env.example .env   # then add your own keys
TODO: install command
TODO: run command
```

**Environment variables:** variable names and what they are for. Values stay in your own `.env`, which is never committed.

| Variable | Required | What it is for |
|---|---|---|
| `FUJI_RPC_URL` | Yes | Fuji RPC endpoint |
| `PRIVATE_KEY` | Only to deploy | Fuji-only deployer key |
| TODO | Yes / No | TODO |

**Tests:** TODO: how to run them and what they cover, e.g. `forge test` → every function that moves funds.

## 12. Project structure

```text
TODO: a short tree of the important folders and files, e.g.
.
├── contracts/      Solidity contracts, tests and deploy scripts
├── app/            frontend
├── hackathon.json  facts for the jury and the judge tool
└── docs/           diagrams and screenshots
```

## 13. What works, what does not

<!-- We want a real, live product. Mock data only for a feature that cannot run live yet, and always declared here and in hackathon.json → mocked. Claiming mocked parts as real costs more than declaring them. -->

| Feature | Status | Notes |
|---|---|---|
| TODO | ✅ Working / 🟡 Partial / 🧪 Mocked / ❌ Not started | TODO |

**Known limitations:** TODO

**Next steps:** TODO: what you would build in the next 3 months, and what you need for it.

## 14. Team

| Name | Role in this project | GitHub | Contact (X / LinkedIn) |
|---|---|---|---|
| TODO | TODO | TODO | TODO |

**After the hackathon:** TODO: will you keep building, and how much time can the team give it?

## 15. Anything else

<!--
Free space. Anything the jury should know that did not fit above: user
interviews, research, market size, extra demos, lessons learned, answers to
the questions judges usually ask (HACKATHON.md, Procedure step 6). Use
whatever format you like, or delete the section.
-->

TODO: or delete this section.

## 16. License

[MIT](LICENSE).

---

<sub>Built at the DeFi Hackathon by 4Vision × Team1 Türkiye. Started from the DeFi Hackathon template, based on the <a href="https://github.com/Team1-Turkiye/hackathon-template">Team1 Türkiye hackathon template</a>.</sub>
