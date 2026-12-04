# Oldubitti live demo

Working stage outline. Start at slide 4 of the [presentation](../presentation/README.md). The pilot target is 30–60 seconds from the traveler's instruction to the displayed test eSIM code, using a pre-funded vault and active spending grant. Show the actual elapsed time and where Avalanche payment confirmation fits in the flow.

**Stage setup.** Prepare the funded test vault and capped grant before the first instruction. The verified hosted purchase used Grok Bot. Use a fresh authorized session for each trial. [Presenter preflight](../docs/plans/05-dot-setup-and-live-demo.md#presenter-preflight)

| Moment | Presenter action | What the audience should see |
| --- | --- | --- |
| Set the task | Show the starting test balance. Start the timer when sending the instruction to the agent. “Almanya’da yedi gün için en az 5 GB internet al. Toplam 10 test USDC’yi geçme. Uygun seçeneklerden en hızlısını seç.” | One instruction starts both quote requests. The agent picks the shortest estimated delivery time within budget. |
| Follow the payment to delivery | Stop the timer when the test code appears. Show the matching Fuji receipt and the seller's dashboard. | The seller verifies the USDC payment before releasing the code. The receipt shows the seller and platform amounts. |
| Repeat with a lost reply | Drop the fastest seller's acknowledgment after it accepts a fresh task. Check the same task and retrieve the original order. | The purchase continues under the original budget. The other seller receives zero orders for that task. |
| Return to the pitch | Leave the receipt on screen while explaining the spending limit and fees. | A concrete example for the technical and business slides. |

For jury interaction, keep two fresh trials available: reduce the budget to change the seller choice, or drop A's acknowledgement after acceptance. In the second trial, recover A's original reservation and show B's dashboard with zero purchases for that task. [Dot setup and trial prompts](../docs/plans/05-dot-setup-and-live-demo.md) · [Seller recovery sequence](../docs/plans/02-oldubitti-purchase-engine.md#seller-recovery)

## After each rehearsal

Record the date, agent or browser, URLs, task ID, public transaction hash and any manual intervention. For agent trials, start at instruction submission and stop at the first display of the test code. Capture approval time, quote collection, Fuji payment submission to observed confirmation and confirmation to code display. Time the same task by hand from when the buyer starts comparing offers until the code appears. Use the same package requirements, spending limit and pre-funded setup for both paths. Report results against the pilot target and label simulated fulfillment on screen. Keep delivery links and codes private.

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

## Direct HTTPS Grok Bot rehearsal · 4 December 2026

The user instruction appeared at 17:14:17 Istanbul and Grok Bot reported test eSIM delivery at 17:14:36, approximately **19 seconds** apart. A scoped HTTPS relay received the authenticated request at 17:14:23.572 and recorded receipt of the delivered order at 17:14:30.135, a **6.563 s** interval. Oldubitti's engine recorded **5.543 s** from task creation to delivery. The conversation timestamps have one-second resolution. This completed test used the shared Fuji vault. The separate recording bot is configured to use the personal vault.

The new task `0x8b0b0c52c1e6908a023bc6bfd86ba2053adc6ffb4e1e7fd1a15c9b8755f5109c` reserved 10 test USDC. The settlement receipt shows **9.00** transferred to Hızlı Hat and **0.50** to the platform. The conversation reported simulated delivery and included the receipt. [Reservation](https://build.avax.network/explorer/fuji/c-chain/tx/0x0f0e83a39660fcbf580cbfbed9e38b930ddcc2269b78fb2db658613e8579fdaa) · [Settlement](https://build.avax.network/explorer/fuji/c-chain/tx/0xd12eeadd2ed26d12f7e45f14658cf837fef36b1fd1717f200050fdf1c6047781)

## Personal recording take recovery · 4 December 2026

The recording take reserved 10 test USDC. Hızlı Hat's quote endpoint returned HTTP 500 and the signer stopped at the quote step. The relay returned HTTP 409 to Grok Bot. After adding retries for transient seller HTTP failures to the local signer, the operator resumed the original task `0x33f74bd58b55abefda764743e68c6a4263d091463d7b00a5bde9dd6ae2db3ed7`. The signer retrieved both quotes, selected Hızlı Hat, verified one Fuji settlement and retrieved the simulated delivery. The receipt contains **9.00 test USDC** to Hızlı Hat and **0.50** to the platform. The personal vault ended with **1.00 available, zero reserved**. This take used manual recovery. [Reservation](https://build.avax.network/explorer/fuji/c-chain/tx/0xf9f312c9d7681e460f14e71b29ec7226dfaef2974cfa15ddfa8cbd84912359ef) · [Settlement](https://build.avax.network/explorer/fuji/c-chain/tx/0x6810e95eb445ba74a22988c206efbf18ead7a36fc083b407d16e42424ac655f2)

## Personal vault single-command run · 4 December 2026

The presenter sent the instruction at 17:48:00 Istanbul. Grok Bot reported simulated delivery at 17:48:27, about **27 seconds** later. The bot reported **16.1 seconds** for its script. The new task `0x97d1b487da8e4434561a0a9e752d5e7fb5e4a349c293792149df00beadf6797e` reserved 10 test USDC. One Fuji settlement paid 9.00 to Hızlı Hat and 0.50 to the platform. [Reservation](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) · [Settlement](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5)
