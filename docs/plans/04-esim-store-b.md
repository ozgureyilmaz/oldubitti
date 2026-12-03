# 04 · Store B, the economical eSIM seller

**Goal.** Demonstrate that a second merchant can integrate using the published interface with its own prices, stock and order data. Inputs are the shared interface, Store B's test signing and payout identities, and its own deployment credentials.

## Build steps

1. Deploy a separate storefront and dashboard with an independently seeded pool of test codes. Offer the same Germany, seven-day, 5 GB product. Estimate eight seconds of simulated preparation. Give it a distinct visible seller identity.
2. Return a signed quote of 8.25 test USDC list price plus 0.25 buyer service fee. The 8.50 total pays 8.00 to B and 0.50 to the platform. Use integer base units in the API.
3. Implement quote, reserve, status and delivery against B's private store. Sign only B's quotes. Verify B's specific confirmed payout before revealing a code. Use an order ID namespace distinct from A's.
4. Show quotes, accepted orders and delivered orders separately. Receiving a quote request alone must never create a sale or increase earnings. Match displayed proceeds to B's own Fuji address.

## Acceptance and handoff

| Scenario | Expected B outcome |
| --- | --- |
| 9 USDC task cap | B wins on eligibility, pays out 8.00 to B and 0.50 to the platform |
| 10 USDC, A definitively rejects | B fulfills the original task within the same reservation |
| A accepts but its HTTP response is lost | B may have quoted; it receives no purchase and no payout |
| 8 USDC cap or expired B quote | No debit or delivery on that quote |
| Duplicate delivery after a restart | Same B order and same code |

Use the independent URL and buyer-visible test order receipt in rehearsal. Airalo's partner sandbox is a useful real-world comparison for a test order that provisions no mobile service. It is not a dependency for this mock seller. [Airalo sandbox and production differences](https://developers.partners.airalo.com/sandbox-mode-2114305m0)
