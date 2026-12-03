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
