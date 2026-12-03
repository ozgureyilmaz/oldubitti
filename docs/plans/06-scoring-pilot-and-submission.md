# 06 · Judging evidence, traveler pilot and submission

**Goal.** Make each claim inspectable in under two minutes. The organizer scores seven criteria on a draft 100-point rubric. The proposed demo uses Fuji C-Chain. The separate +5 bonus requires live transactions on an independently justified Avalanche L1. Five judges determine the score. [Official judging rules, Q-008 to Q-014](https://hackathon.4visiontalks.com/HACKATHON.md)

| Criterion | Weight | Evidence to deliver |
| --- | ---: | --- |
| Technical execution and security | 25 | End-to-end trace, Foundry tests for every funds path, concurrency and restart results, and a risk table linking failure cases to tests |
| Market need and problem | 20 | First user, their last travel-connectivity purchase, how they handled a failed order, and observations from the pilot |
| Avalanche integration | 20 | Verified contract source, addresses, deploy transaction, funding and settlement receipts, seller/fee balance deltas and expiry release |
| Business plan | 10 | Reconcile one basket, name both payers, identify variable costs and test distribution through one international event organizer |
| UI/UX and branding | 10 | Accessible buyer flow, two distinct merchant identities, text status indicators, mobile layout, receipt and explorer link |
| Pitch and presentation | 10 | Real Turkish Dot interaction, short public video, working live jury controls and a two-minute Q&A rehearsal |
| Innovation | 5 | Use two apparently identical missing replies to show when switching sellers is correct and when it risks a duplicate purchase |

## Steps

1. Invite three recent travelers. Ask what happened on their last journey before describing the product. Have each try a task, then change one constraint. Record completion, elapsed time, interventions and points of confusion. Ask what they would pay for successful fulfillment and why. Record actual participation. Obtain permission before publishing any identifiable quote.
2. Run at least five trials per principal scenario where time permits. Distinguish repeat trials from distinct participants. Capture quote time, Fuji confirmation time and request-to-code time; report sample counts, failures and whether the vault was pre-funded. A speed comparison requires equivalent inputs and conditions.
3. Explain the economics with Store A's 9.50 test purchase, 9.00 seller proceeds and 0.50 gross platform revenue. Deduct acquisition, payment, infrastructure, support and refunds when discussing contribution margin. Airalo documents affiliate commission and Bitrefill documents attribution on delivered orders. These are comparables; Oldubitti's 0.25 + 0.25 fees remain a hypothesis. [Airalo affiliate program](https://partners.airalo.com/solutions/affiliates) · [Bitrefill partner integration guide](https://docs.bitrefill.com/docs/mcp-partner-integration-guide)
4. Record a public video under 2:30. Use 0:00–0:20 for the traveler and Dot request, 0:20–0:55 for competing quotes, 0:55–1:35 for A's rejection and B's delivery, 1:35–2:05 for Fuji and revenue, and 2:05–2:25 for the observed pilot result and next distribution test. Use two distinct tasks if showing a successful A purchase before the failure example. Label simulated inventory, delivery estimates and eSIM codes on screen.
5. Publish stable buyer and merchant URLs. Put verified evidence in README sections 3, 4, 7, 8.1 and 13, and in the corresponding manifest fields. Verify the video and frontend in a signed-out browser. Run the official submission checker locally. The starter workflow is conditional on a fork; a skipped workflow is insufficient as evidence. [Participant guide](../PARTICIPANT_GUIDE.md)
6. Keep organizer confirmation of the standalone repository format on the participant checklist. Prepare the packet by 16:00 on 5 December 2026, Istanbul time. The participant submits via their private team page by 16:30. Keep private panel URLs and participant data out of the public repo. [Manual participant tasks](../../todo.md)

## Acceptance

A judge can open the product, try a budget or failure scenario, follow the money and identify the mock boundary. Every metric has an observed run, every onchain claim has a receipt, and every untested market claim is labeled as a hypothesis. Handoff consists of the live URLs, public video, final manifest, verified addresses, and a short Q&A on risk, first customer, pricing and the next pilot.
