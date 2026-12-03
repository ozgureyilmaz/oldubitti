# 02 · Purchase engine and buyer dashboard

**Goal.** Turn one user instruction into one recoverable order. Inputs are the vault ABI, grant, seller endpoints, signed quotes, and a stable request ID generated once per user purchase intent. Preserve the same ID across retries. A user can explicitly start a new task.

## Build steps

1. Persist the task before external calls. Scope the request ID to the buyer session and enforce uniqueness. Store requirements, deadline, spending cap, seller attempts, chain transaction hashes and delivery status in PostgreSQL. Use atomic state transitions and a resumable worker so two browser tabs or worker retries cannot start two active seller attempts.
2. Reserve the task budget. Ask both sellers for quotes concurrently. Filter by destination, data, validity, price including fees and unexpired offer. With speed priority rank by estimated delivery time, then total price, then stable seller ID. Record every rejection reason.
3. Call the selected seller's reserve operation using the same task and attempt IDs. The merchant must persist inventory allocation before acknowledging acceptance. A definitive rejection permits the next eligible seller. A timeout triggers a status lookup with the original IDs. Switch only after terminal rejection or confirmed cancellation. A missing response or inconclusive lookup leaves the task pending until reconciliation or expiry.
4. For a confirmed reservation, recheck expiry and submit vault settlement. Persist the transaction hash and reconcile state from the receipt or indexed task event after restart. An unknown transaction outcome leads to a chain read. An expired unpaid reservation releases its seller hold. Never initiate a second purchase while resolving a paid order.
5. Retrieve delivery after settlement. A lost delivery response retries against the same seller order. If fulfillment remains unavailable after payment, show a paid, undelivered support case with receipt. The baseline includes recovery and expiry release; post-settlement reimbursement would require its own transaction and evidence.
6. Render a single buyer timeline with both quotes, selection reason, amount reserved, seller net, platform fee, free balance and explorer link. Persist timestamps for task creation, quote responses, order reservation, chain confirmation and delivery. The buyer alone can view their test code.

## Cross-service contract

| Operation | Required result |
| --- | --- |
| Quote | Signed seller, task and terms hash, product, six-decimal amounts, payout address, expiry and estimated delivery time |
| Reserve | Durable order reference, accepted or definitively rejected state; repeated calls return the same outcome |
| Status | Current state and reference for the original attempt, including expired or cancelled where applicable |
| Deliver | The original test code after verifying the finalized settlement for this seller, vault and task |

x402 already documents retry deduplication for a paid HTTP resource. Oldubitti's additional responsibility is preserving one buyer intent across independent sellers, especially when acceptance is ambiguous. [x402 Payment-Identifier](https://docs.x402.org/extensions/payment-identifier)

## Acceptance and handoff

Run one normal purchase, a budget change, definitive rejection, a lost reserve response, a lost delivery response and a process restart immediately after settlement. For each, save the task timeline and count actual reservations, usable codes and settled payments. An unresolved task must show no second seller purchase. Hand the verified task interface and sample inputs to Dot and the pilot.
