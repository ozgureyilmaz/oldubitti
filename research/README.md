# Agentic commerce evidence for Oldubitti

Evidence window: 24 November–3 December 2026, inclusive. The window refers to publication or a dated dashboard update. Observation periods and baselines vary. This is a working evidence file for additions from the founder.

## Purchases and spend

| Publication | Observation and comparison | Scope and caveat |
| --- | --- | --- |
| [1 Dec · Stripe chief economist Ernie Tedeschi, Link data](https://x.com/ernietedeschi/status/2127898876992462854) | Cyber Monday vs the preceding Monday: agentic spending volume rose 65% and transaction count rose 55%. From Black Friday through Cyber Monday, 31% of Link agent-wallet shoppers made at least two purchases. Airfare and travel represented about one-third of spend from October through early November. | Wallet purchases requested by people. Repeat purchases within four days do not establish long-term retention. Travel spend includes airfare and gives no eSIM-specific count. |
| [28 Nov · Tedeschi, Black Friday update](https://x.com/ernietedeschi/status/2126761033972727947) | Link agentic volume on Black Friday was 95% higher than the preceding Friday. | Same reporting family as the 1 Dec update. Holiday uplift and a small initial base matter. |
| [1 Dec · Forter, dated Cyber Week report](https://www.forter.com/blog/ai-shopping-agents-cyber-week/) | The number of orders identified as agent-placed on Forter's network reached 202 times its 2025 Cyber Week level. Average order value was $224 for agent checkout and $99 for direct purchases. | Forter identifies a small base in 2025. Network-specific; the report does not provide an absolute number of agent orders to size this market. Prefer this dated figure in the pitch. |
| [3 Dec snapshot · Forter tracker](https://ai.forter.com/agentic-bfcm) | Dashboard showed 204× for its 26 Nov–1 Dec cut and said 81% of agent orders in the week of 23 Nov used merchant pages, 19% a commerce protocol. | The live snapshot overlaps the 202× report. Use one series only. The 19% includes multiple protocols and does not measure x402 adoption. |
| [29 Nov · Drew Fallon, Iris brands](https://x.com/drewfallon12/status/2127082534517260667) | Black Friday agentic checkouts reached 3.7 times the prior year's level and accounted for less than 0.2% of all orders at Iris brands. | The author gives no absolute count or number of brands. Useful as a denominator and a counterweight to growth multiples. |

## Discovery, bounded payments and infrastructure

| Publication | What the primary source establishes | Use in the pitch |
| --- | --- | --- |
| [1 Dec · Adobe Analytics](https://news.adobe.com/news/2026/12/us-cyber-monday-hits-record) | On Cyber Monday, click-through traffic from AI sources to US retail sites rose 91% year over year. Those visits converted at a rate 72% higher than visits from other sources. | Discovery behavior. The purchaser may complete checkout manually. Do not add this to agent order counts. |
| [24 Nov · Walmart](https://corporate.walmart.com/news/2026/11/black-friday-deals-with-meta-muse/) | Walmart announced shopping through Meta Muse with an agent profile, spending limits, approvals and purchase history in a Walmart account. | Product precedent for delegated spend. No order count. Oldubitti's multi-seller recovery is a separate hypothesis. |
| [27 Nov · TrueLayer and Papa Johns](https://truelayer.com/newsroom/announcements/papa-johns-truelayer-agentic-pay-by-bank/) | The provider reported an agent-initiated UK bank payment in the FCA sandbox with a customer-selected mandate and bank-enforced limits. | Pilot evidence that a spending cap can be enforced outside the model. No proof of rollout or volume. |
| [24 Nov · XRPL case study, updated 25 Nov](https://xrpl.org/blog/2026/heurist-t54-xrpl-case-study-agentic-payments) | Heurist reported more than 10 million RLUSD transactions settled through t54's x402 facilitator. | Primarily machine payments for inference on XRPL. No inference about consumer orders, unique users or Fuji demand. |

## How an agent chooses a seller

**28 Sep · Founder's example, outside the ten-day window.** Kalan Peace traced Meta Muse shopping tasks to the store page on 25–28 September. Catalogs in the traced tasks returned 40–71 items. Muse typically checked three merchant pages and displayed two or three cards. In one cookware task, its first card came from position 30. In a fashion task it surfaced a pre-owned dress despite a request for new items. The shopping tasks ran in one chat and ended before purchase. The observations establish a selection and verification stage. A useful Oldubitti test would give the agent an attractive offer that violates a hard constraint and check that it never reaches settlement. [Caeliai report and linked evidence](https://caeliai.com/blog/reverse-engineering-how-muse-shops)

## Stripe, Tempo and x402 follow-up

| Source | Finding | Interpretation for Oldubitti |
| --- | --- | --- |
| [1 Dec · Stripe chief economist, original X article](https://x.com/ernietedeschi/status/2127898876992462854) | 41% of Link agent-wallet shoppers over Black Friday–Cyber Monday were new, and 31% purchased at least twice. | Same cohort and source as the first row above. Those categories may overlap. Useful for the opening slide; four days of activity cannot establish retention. |
| [24 Nov · Tempo Team, Visa CLI and MPP](https://tempo.com/blog/visa-cli-brings-verified-agents-to-mpp-with-trusted-agent-protocol/) | A merchant can verify the agent's TAP signature before settlement. A US Visa card verifies the owner-agent link; the agent pays in OUSD on Tempo. | First-party integration evidence. This announcement supplies no consumer order count or MPP market share. |
| [30 Nov · Brendan Ryan on X](https://x.com/brendan_j_ryan/status/2127471099604836703) | Ryan argues that agent purchases will largely shift existing e-commerce demand into a different channel. | An individual's interpretation. Test whether the traveler already buys the service, then whether delegating the purchase is valuable. |
| [24 Nov · XRPL, Heurist and t54](https://xrpl.org/blog/2026/heurist-t54-xrpl-case-study-agentic-payments) | The case study reports more than 10 million Heurist RLUSD settlements via t54 and a seven-day average of 134,618 daily agentic transactions across the broader XRPL population. | Different populations. This is the same case study already listed above. No consumer checkout or Avalanche volume can be inferred. |

**Historical comparison.** Visa and Artemis reported about $15 million adjusted x402 volume across 109.6 million transactions since launch. For MPP's first few weeks they reported about $25,000 across 115,000 transactions. Data cutoff 21 April 2026; article last updated 14 July. Different protocol lifetimes and a historical cutoff make these unsuitable for a current market-share slide. [Visa and Artemis research](https://www.visa.com/en-us/thought-leadership/innovation/agentic-payments-from-the-ground-up)

**Existing competition.** Stripe documented incremental authorization and checkout recovery guidance in September, including escalating payment verification to the user. The distinctive Oldubitti scenario to demonstrate is recovery across independent sellers under one capped task when the first reservation's status is ambiguous. [Stripe Link product announcement, 29 Sep](https://stripe.com/blog/helping-personal-agents-shop-more-intelligently-and-reliably-with-link)

## Suggested slide

“Agent purchases are observable and growing from a small base. Across the Black Friday–Cyber Monday weekend, 31% of shoppers using Link's agent wallet purchased at least twice. At Iris brands, agent checkout still represented under 0.2% of Black Friday orders.” Put both source links directly on the slide. The populations and periods differ.

For the demo: “Our question is what happens when a traveler gives one budget to an agent and the first seller goes silent.” External data above do not measure duplicate purchases, seller failure rates, willingness to pay Oldubitti's fee, or demand for USDC. Use the traveler pilot to investigate those questions.

## Additions

For each new link, record author, publication date, metric, denominator, population, comparison period and whether it measures referrals, orders, spending, a pilot or infrastructure. Links that repeat the same original dataset count once.
