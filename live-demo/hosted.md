# Hosted Fuji rehearsal

- [Oldubitti buyer](https://oldubitti.solodot.io/)
- [Hızlı Hat mock eSIM store](https://hizli-hat.solodot.workers.dev/)
- [Ekonomik Hat mock eSIM store](https://ekonomik-hat.solodot.workers.dev/)

The buyer and both shops run on separate Cloudflare Workers. Each seller has its own storefront, package and price. The storefronts link to Oldubitti for quotes and checkout. The buyer reads the deployed Fuji vault and serves general purchase requests. The two participating sellers simulate Germany eSIM inventory, ETA and delivery. Public visitors can compare offers and view the vault state. Each private agent invitation carries one purchase slot, capped at 10 test USDC, and can retrieve only its own orders. The vault enforces a shared 20 test USDC cap. The separate presenter invitation adds fault controls and shares the same vault cap.

On December 3, all three sites loaded signed out at a 390 px viewport without horizontal overflow. The live API enforced separate invitation scopes, presenter-only fault modes and private delivery lookups. A WebMCP-enabled Chrome test invoked `get_quotes` against the hosted buyer. Grok Bot used its own browser to fetch both quotes and inspect both simulation labels and Fuji status. Dot's web workspace reported unavailable during this check. Fuji funding and authorized agent purchases await owner approval.

## Rehearsal

1. The owner reviews the active vault and network. Prepare the unsigned grant using the verified deployment and the public agent and merchant identities. [Fuji grant preparation](fuji.md#3-prepare-one-bounded-grant-and-one-funding-transfer)
2. Run `OLDUBITTI_SIGN_PORT=64639 node scripts/hosted-fund.mjs` on the presenter's machine. It reads the prepared unsigned grant from the private `.oldubitti/hosted/grant.json` file and binds to loopback. In MetaMask on Fuji (43113), the owner reviews the 20 test USDC x402 authorization, agent-only test AVAX gas transfer and limited vault grant. The direct funding example in the standalone Fuji guide is a separate alternate flow.
3. Open the buyer in two fresh browser profiles or separate agent computer sessions. For each, open `/?rehearsal=1` and activate the corresponding role with its private invitation. The site registers `get_quotes`, `fulfill_purchase` and `get_order` if the browser supports WebMCP. A general HTTPS client can use the same API with its role's bearer invitation. Keep invitations in the owner's local files and enter them only in the authorized client's direct credential or browser form.
4. Ask the first agent to buy 5 GB for seven days in Germany with a cap of 10 test USDC. Ask the second agent the same with a cap of 9 to exercise the other seller. Record platform tool approval, elapsed time, actual chain receipts and isolation checks. Keep codes and credentials private.

## HTTPS API

`GET /api/session` shows the authenticated client's checkout state and the public vault status. A public quote uses `POST /api/quotes` with JSON `{"requirements":{"category":"esim","description":"eSIM mobile data","constraints":{"country":"DE","dataGB":5,"days":7}}}`.

An invited client uses `POST /api/purchase` with the same `requirements` plus a stable `requestId` and a `cap` in micro test USDC. Repeat the identical body after an interrupted first request. `GET /api/order?taskId=...` reads the task and `POST /api/resume` with `{"taskId":"..."}` reconciles it. HTTP responses and store dashboards omit other buyers' private fulfillment data. Use the earliest receipt that can be independently reproduced for a rehearsal record.

The separate owner funding invitation is required for `POST /api/fund`. The first response advertises `PAYMENT-REQUIRED` with the exact Fuji USDC contract, amount and buyer vault. The follow-up carries an EIP-3009 payload in `PAYMENT-SIGNATURE`. The endpoint persists that authorization before requesting settlement and reconciles its nonce, Fuji receipt, exact transfer and block-level vault balance delta. A `202` response is pending. Use the same authorization or poll the same endpoint to recover its result. `PAYMENT-RESPONSE` accompanies a verified funding receipt. The final purchase proceeds through `OldubittiVault.settleTask`, which transfers the seller and platform shares atomically.

## Deployment and secrets

Build from the repository root with `NEXT_PUBLIC_OLDUBITTI_HOSTED=1 pnpm --filter @oldubitti/buyer build`. The hosted export goes to `apps/buyer/dist`. With Cloudflare authentication, deploy the buyer with `pnpm dlx wrangler@4.168.0 deploy --config hosted/wrangler.jsonc` and the stores with `hosted/wrangler.store-a.jsonc` and `hosted/wrangler.store-b.jsonc`. The stores use Cloudflare's free Worker hostnames as their main links and have custom-domain aliases. They use an internal service binding to read aggregate seller stats.

The previous storefront links redirect to the new homes. Their redirect config is `hosted/wrangler.store-redirect.jsonc`, with `--env fast` and `--env value` for the two prior Workers.

For the first setup, `node scripts/prepare-hosted-demo.mjs` creates private one-time provisioning files under `.oldubitti/hosted/` plus public test identities. Import `cloudflare-upload.json` with `wrangler secret bulk` against the buyer Worker. Use those same public identities when preparing the unsigned grant. Preserve the durable namespaces and existing signer identities during a running grant. The owner wallet is separate from the three Worker-held test signers.
