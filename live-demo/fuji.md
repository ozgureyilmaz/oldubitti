# Fuji preparation and user-controlled signing

These commands prepare unsigned transactions; they do not sign, broadcast, fund, verify a deployment on an explorer, or prove the Dot/x402 flow. Sign and broadcast only after the human explicitly authorizes the first funded transaction and supplies an authorized **Fuji-only test account**. Never paste private keys, seed phrases, or keystore passwords into chat, commands, or files in this repo. The user operates the hardware wallet or Foundry keystore directly. The scripts cannot provide confirmation on the user's behalf.

## What is needed

- A fresh authorized EOA public address (`OWNER`) on Fuji with test AVAX for deployment and transactions, plus at least 20 test USDC for direct funding. The public-address preflight reports balances; a nonzero AVAX balance alone does not prove there is enough gas. [Avalanche faucet](https://build.avax.network/console/primary-network/faucet) · [Circle testnet faucet](https://faucet.circle.com/)
- The platform fee recipient for deployment. The owner can explicitly designate their own test address. The later grant requires the agent, two seller signing identities, and their payout addresses. Both merchant signing keys and the agent signer must remain private. Confirm these identities with their actual operators; do not substitute invented addresses.
- A Ledger or local Foundry keystore controlled by the human, and their approval of each presented transaction. See [Foundry wallet options](https://getfoundry.sh/cast/reference/send/). Actual external-platform confirmations remain in force.
- `pnpm install`, then `npm ci --prefix contracts` and `forge build --root contracts`. A compatible Node 22+ and Foundry are needed. The commands below run from the repository root.

The scripts check chain ID 43113, compare the pinned native Fuji USDC address against the live [Circle registry](https://developers.circle.com/stablecoins/usdc-contract-addresses), check onchain token code and six decimals, simulate, and estimate gas. A private authenticated RPC may be passed as `--rpc`; don't paste its credentials into chat. The public default is `https://api.avax-test.network/ext/bc/C/rpc`. Read-only simulation and estimation can fail even on an otherwise healthy network; they are not proof of a future transaction.

## 1. Read-only preflight

```sh
node scripts/fuji-preflight.mjs --owner "$OWNER"
```

The output reports AVAX and test USDC, plus the registry and explorer links. The funding threshold is 20 USDC; retain additional AVAX for deploying, creating the grant and funding. Obtain the actual account and test funds before continuing.

## 2. Prepare the deployment

Confirm the public addresses for `OWNER` and `PLATFORM`. The buyer may explicitly choose the same test address for both roles. Set these in the human's shell after confirming the intended accounts. These are public addresses, not private keys.

```sh
node scripts/fuji-deploy.mjs deploy --owner "$OWNER" --platform "$PLATFORM" > /tmp/oldubitti-fuji-deploy.json
```

Inspect the summary and transaction data. The program uses the current local build and the canonical test USDC; it returns unsigned constructor data and an estimate. If the owner lacks gas the estimate may fail. Review the generated transaction, chain, fee and recipients immediately before signing. The following is an example for the **human** to operate with a Ledger (the arguments are public data). It broadcasts a transaction and must not be executed by the agent before the explicit account and user approval:

```sh
cast send --rpc-url https://api.avax-test.network/ext/bc/C/rpc --chain 43113 --from "$OWNER" --ledger --create "$(node -p 'JSON.parse(require("fs").readFileSync("/tmp/oldubitti-fuji-deploy.json")).transaction.data')"
```

Alternatively the human may use `--account <keystore-name>` instead of `--ledger`, and enter the keystore password interactively. Do not put a password or raw private key in a shell argument. Confirm the successful receipt and retain its `contractAddress` as `VAULT` and transaction hash as `DEPLOY_TX`. Verify contract source on the explorer, then record the real deployment and hash in README section 3.1 and `hackathon.json`. Source verification is a separate step; these scripts do not perform it.

## 3. Prepare one bounded grant and one funding transfer

The setup requires the confirmed `VAULT` and `DEPLOY_TX`. The script checks receipt success, creator, exact creation bytecode and constructor args against this local build, and reads the deployed owner, token and platform. Retain the exact build artifact for these checks. A grant is prepared only when no grant exists. The agent cap is 10 test USDC per task and 20 total; expiry is an explicitly supplied Unix timestamp at most 24 hours ahead. Enter confirmed addresses and expiry in the shell:

```sh
node scripts/fuji-deploy.mjs grant --owner "$OWNER" --platform "$PLATFORM" --vault "$VAULT" --deploy-tx "$DEPLOY_TX" --agent "$AGENT" --seller-a "$SELLER_A" --payout-a "$PAYOUT_A" --seller-b "$SELLER_B" --payout-b "$PAYOUT_B" --expiry "$EXPIRY" > /tmp/oldubitti-fuji-grant.json
node scripts/fuji-deploy.mjs fund --owner "$OWNER" --platform "$PLATFORM" --vault "$VAULT" --deploy-tx "$DEPLOY_TX" > /tmp/oldubitti-fuji-fund.json
```

Funding uses a direct 20 USDC ERC-20 transfer, **not x402**. It is prepared only when the vault balance is zero and the owner has 20 test USDC. This is a point-in-time check, not an onchain idempotency guarantee: never sign the same funding transaction twice, and recheck balance and transaction status if a response is lost. Simulations do not lock state. Re-run each preparation immediately before signing and inspect the unsigned JSON and any wallet prompt. The human may send each approved transaction separately using the same wallet controls, for example:

```sh
cast send --rpc-url https://api.avax-test.network/ext/bc/C/rpc --chain 43113 --from "$OWNER" --ledger "$VAULT" "$(node -p 'JSON.parse(require("fs").readFileSync("/tmp/oldubitti-fuji-grant.json")).transaction.data')"
cast send --rpc-url https://api.avax-test.network/ext/bc/C/rpc --chain 43113 --from "$OWNER" --ledger 0x5425890298aed601595a70AB815c96711a31Bc65 "$(node -p 'JSON.parse(require("fs").readFileSync("/tmp/oldubitti-fuji-fund.json")).transaction.data')"
```

Check both receipts, read the vault's USDC balance and grant state on Fuji, and record real transaction hashes. Then verify a real reserve and settlement independently, including seller/platform balance deltas and rejection of a duplicate task. Record the actual receipts in README section 3.2 and `hackathon.json`. Until those checks are complete, the money path is only locally tested and both merchants are mocks.
