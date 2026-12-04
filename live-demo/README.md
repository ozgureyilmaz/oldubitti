# Oldubitti live demo

Working stage outline. Start at slide 4 of the [presentation](../presentation/README.md). Adjust the sequence after observing the actual Dot prompt, any confirmation step, merchant responses and Fuji confirmation time.

**Stage setup.** Preload the test-only environment and capped grant before the first instruction. Rehearse Dot first and Grokbot as the alternate. Choose the agent that completes the one-command test without an intervening presenter action. [Presenter preflight](../docs/plans/05-dot-setup-and-live-demo.md#presenter-preflight)

| Moment | Presenter action | What the audience should see |
| --- | --- | --- |
| Set the task | Show the starting test balance. Tell Dot: “Almanya’da yedi gün için en az 5 GB internet al. Toplam 10 test USDC’yi geçme. Uygun seçeneklerden en hızlısını seç.” | A single task with the user's constraints; both mock stores return offers. |
| Change one condition | In the planned rejection scenario, the fast seller declines before accepting the order. | The economical seller can fulfill the same task under the original cap. |
| Follow the money | Show the selected seller's dashboard alongside the buyer receipt. Open the matching Fuji transaction. | For the planned Store B order, 8.50 test USDC leaves the buyer's budget, 8.00 goes to B and 0.50 goes to the platform. The buyer receives the mock eSIM code. |
| Return to the pitch | Leave the receipt on screen while explaining the spending limit and fees. | A concrete example for the technical and business slides. |

For jury interaction, keep two fresh trials available: reduce the budget to change the seller choice, or drop A's acknowledgement after acceptance. In the second trial, recover A's original reservation and show B's dashboard with zero purchases for that task. [Dot setup and trial prompts](../docs/plans/05-dot-setup-and-live-demo.md) · [Seller recovery sequence](../docs/plans/02-oldubitti-purchase-engine.md#seller-recovery)

## After each rehearsal

Record the date, demo path used (Dot or jury browser), URLs, task ID, public transaction hash, request-to-code time, any manual intervention and the one change to make before the next run. Add screenshots only from completed runs. Keep delivery links and codes private. Use the clearest verified trial for the submission video and identify simulated telecom fulfillment on screen.

## Local rehearsal · 3 December 2026

Run `pnpm demo` after the build in the root README. The runner starts a private Anvil chain and three HTTP endpoints. The two merchant handlers in this runner share a Node process and use separate databases, keys and payout addresses. Each merchant also has a standalone process entry point. Restarting the whole runner starts a fresh drill.

| Local test, fresh prefunded session each time | Completed / attempts | Median purchase request to returned code |
|---|---:|---:|
| 10 USDC, A normal | 5/5 | 45 ms |
| 9 USDC, B eligible | 5/5 | 37 ms |
| A rejects, B fulfills | 5/5 | 45 ms |
| A accepts, acknowledgment lost | 5/5 | 39 ms |
| Delivery response lost, same order resumed | 5/5 | 53 ms |

These are repeated automated local HTTP trials. Timing starts at the purchase POST and includes delivery retries. The 3 s and 8 s estimates are simulated ranking inputs. In each of five unresolved-status trials, A retained the only attempt and neither seller received a payment. A separate short-deadline integration test checked automatic release of the unpaid reservation and the merchant hold.

The ChatGPT in-app browser discovered all three site tools. A manual browser purchase returned A's test code and showed 10.50 free after 0.06 s on the page timer. Reloading preserved the code and balance. A second prepared purchase through `fulfill_purchase` with a 9 USDC ceiling returned B's code in 89 ms from invocation to tool result. `get_order` retrieved the same receipt and code. Setup preceded both timers. This run used the app's local browser tool connection. The presenter's natural-language Dot interaction, its confirmation time, a public Fuji receipt, and Grokbot are still unverified.

## Hosted Fuji rehearsal · 4 December 2026

Grok Bot used its own authorized browser session to purchase one Germany 5 GB, seven-day mock eSIM. Checkout proceeded without an additional user approval after the invitation was activated. The application recorded 11.543 s from task creation (09:29:33.115 Istanbul) to recorded test-code delivery (09:29:44.658). The Grok Bot conversation shows the session-ready message at 09:28:56 and its report of delivery at 09:30:04, approximately 68 s apart. The first browser appearance of the code was not independently timestamped.

Task `0xabe63ce0f5d31002f73c97859491b15bd472c2633c113214fef115daf4b32a5b` reserved 10 test USDC and settled once. Hızlı Hat received 9.00 test USDC, the platform received 0.50, and the vault retained 10.50 available with zero reserved. The test code stays private. [Reservation](https://testnet.snowtrace.io/tx/0x594d0928de02f2d71b152ca41ed92aae5096c933d803a972943ca9f0ac73a3c5) · [Settlement](https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1)
