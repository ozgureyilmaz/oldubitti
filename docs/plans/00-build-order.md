# Oldubitti build order

**Planning baseline · 3 December 2026.** These documents describe a proposed build. Deployment addresses, measurements, pilot results, and integration claims belong in the submission only after verification.

A traveler gives Dot one job: get seven days of mobile data in Germany, at least 5 GB, within 10 test USDC. Two sellers can fulfill it. The traveler authorizes a single purchase. The hard decision comes when the preferred seller goes silent: switching is correct after a definitive rejection, but could buy a second package if the first reservation actually succeeded.

[Architecture diagram](https://github.com/ozgureyilmaz/oldubitti/blob/submission-readme-2026-12-04/README.md#8-architecture) · [Purchase sequence](02-oldubitti-purchase-engine.md#successful-purchase) · [Recovery sequence](02-oldubitti-purchase-engine.md#seller-recovery)

## What each system owns

| System | Responsibility | Evidence to collect |
| --- | --- | --- |
| Dot | Collect the user's constraints, invoke the purchase tool, report the outcome | A recorded real tool call and its matching task ID |
| Oldubitti | Request quotes concurrently, select an eligible seller, recover the order, return its delivery | One timeline spanning both seller attempts |
| Two mock merchants | Independently price, sign, reserve and deliver test products | Separate URLs, order stores, signing identities and recipient balances |
| x402 | Fund a user-specific vault with an exact USDC payment | Facilitator response, confirmed funding transaction and balance increase |
| Avalanche Fuji | Reserve one budget, enforce one settlement, split proceeds and release unused funds | Verified contract, transaction receipts and balance deltas |

Use one pnpm workspace with three Next.js deployments, a shared TypeScript seller interface, PostgreSQL for durable state, Solidity and Foundry for the vault, and viem for chain reads and writes. Give each service its own database credentials and records. The jury browser and Dot must reach the same engine and contract. The project targets the Payments & Stablecoins track on Fuji C-Chain (43113).

## Sequence and exit gates

1. **3 Dec · Prove dependencies.** Verify the presenting account can see a read-only Dot site tool, the three deployments are reachable, and the test wallet can obtain Fuji AVAX and test USDC. Follow [Dot setup](05-dot-setup-and-live-demo.md) and the [vault funding plan](01-oldubitti-vault.md).
2. **3 Dec · Prove the money path.** Fund 20, reserve 10, settle 9.50, observe 9.00 at the seller, 0.50 at the platform and 10.50 free in the vault. A second settlement must fail.
3. **3 Dec · Finish one purchase.** Follow the [engine plan](02-oldubitti-purchase-engine.md) and [Store A plan](03-esim-store-a.md). Refresh the page after payment and retrieve the original test code.
4. **4 Dec · Add the second seller.** Follow the [Store B plan](04-esim-store-b.md). Run the budget switch, definitive rejection, lost acceptance and unresolved status scenarios. Confirm that each site shows its own records.
5. **4 Dec · Rehearse and pilot.** Run from Dot, then from a fresh jury browser session. Invite three recent travelers, report actual participation, measure latency, and freeze features. Follow the [scoring and submission plan](06-scoring-pilot-and-submission.md).
6. **5 Dec · Submit.** Verify contracts, publish accessible links, rehearse, and run the organizer's checker. Target a complete packet by 16:00 Istanbul time. Participant submission closes at 16:30.

If Dot tools are unavailable, use the documented browser path and disclose which path ran. If x402 funding fails, a direct test transfer can unblock vault development; mark x402 funding unverified until it succeeds. If Fuji is unavailable, preserve the last verified receipts and distinguish any replay from a live run.

## Engineering references

The [x402 Foundation](https://github.com/x402-foundation) maintains the [protocol and SDK repository](https://github.com/x402-foundation/x402). Use the [v2 specification](https://github.com/x402-foundation/x402/blob/870953dbba57a1675744cad627f415bd76b7fde8/specs/x402-specification-v2.md) as the protocol baseline. Sources here document capabilities, providers and market examples. They do not imply a partnership with Oldubitti. The [organizer's handbook](https://hackathon.4visiontalks.com/HACKATHON.md) governs submission.

## Future network option

The [Avalanche L1 deployment plan](07-avalanche-l1.md) covers the bonus criteria, the Fuji baseline and the evidence required before a team-chain submission.
