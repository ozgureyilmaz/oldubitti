# 03 · Store A, the fast eSIM seller

**Goal.** Give the audience an independent seller that is usually fastest and can demonstrate two failures with opposite recovery decisions. Inputs are Store A's Fuji test signing identity, payout wallet, private inventory database, and the shared seller contract from the [engine plan](02-oldubitti-purchase-engine.md).

## Build steps

1. Deploy a standalone storefront and merchant dashboard on a stable URL. Seed one Germany package covering seven days and 5 GB. Estimate three seconds of simulated preparation. Mark the product and codes as simulated.
2. Quote 9.25 test USDC list price and 0.25 buyer service fee. Sign 9.50 total, 9.00 seller net and 0.50 platform share. The share includes 0.25 seller commission. Bind the quote to this task and vault.
3. Reserve a unique, non-activating demo code. Enforce one durable reservation per buyer task and attempt. A retry returns the original order. Expire unused unpaid holds. Display inventory status to the merchant while keeping the code private to delivery.
4. Implement three session-scoped presenter settings: normal, reject before creating an order, and commit an accepted reservation then drop the response. Persist the injected outcome so that a request retry cannot change its meaning.
5. Observe confirmed settlement, verify recipient and amounts, then return the reserved test code to the authenticated buyer. Refresh the merchant dashboard from its own reservation and the vault event.

## Acceptance and handoff

At a 10 USDC cap with speed priority A wins. A definitive rejection leaves no allocation and permits B. With a lost acceptance, status recovers A's existing order and B receives no purchase. Without settlement the delivery endpoint withholds the code. Repeating a successful delivery returns the same code. Hand the seller URL, public signing identity and three reproducible task traces to the presenter.

Real provisioning would introduce device installation and operator activation. Bitrefill documents the distinction between purchase, installation and top-up. The stand-in returns a test artifact only. [Bitrefill eSIM lifecycle](https://docs.bitrefill.com/docs/esims)
