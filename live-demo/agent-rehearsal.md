# Agent rehearsal

## Current evidence

`node scripts/agent-rehearsal.mjs` runs **local API simulations**, not Dot or Grok Bot. It starts a disposable Anvil chain and two fresh buyer sessions, labels them for the intended agents, and sends the same request ID in each. Each session has its own vault, task and transaction. A repeated purchase, order lookup and resume must return that session's original receipt and mock delivery; each session's lookup and resume of the other task must return 404. It verifies 20 test USDC initially, a 9 seller payment and 0.50 platform fee, and 10.50 free after settlement. The printed `purchaseToDeliveryMs` starts immediately before the purchase POST and ends when its delivered response has been parsed; setup, quotes, retries and read-back are outside that measurement. No natural-language agent interaction, public hosting or Fuji transaction is proven by this script.

Run after installing and building the project as described in the [root README](../README.md):

```sh
node scripts/agent-rehearsal.mjs
```

## Separate live trials

The current `pnpm demo` server binds to loopback and uses a disposable local chain. A cloud agent cannot reach the laptop's `localhost` through its own browser. Do not claim a live remote rehearsal until a reachable, authorized HTTPS deployment and its test-only backend are ready. The present local runner does not provide durable routing or a Fuji backend. Never expose its unlocked local accounts or assume its local balances are Fuji USDC. Fuji signing and grant setup remain with the user as described in [Fuji preparation](fuji.md).

1. Use one fresh, isolated browser profile/session for Dot and another for Grok Bot, each with its own prepared vault and capped test grant. Confirm the buyer page identifies the intended chain and that each starts with 20 test USDC. Do not share cookies or delivery codes. Separate bot names alone are not session isolation: [Grok Bot's official guide](https://grok.com/guides/bot/grok-bot-101) says bots share site access on their computer. Verify separate browser storage and vaults before purchasing.
2. Open the **same buyer application** in each session. Dot is the first choice; use the page tools `get_quotes`, `fulfill_purchase` and `get_order` if the platform actually exposes them. Give each independent trial its own request ID, and keep the ID unchanged on retry. The shared page presents offers, task status, delivery and receipt. Use the same eSIM example and 10 test USDC ceiling for both; the sellers are simulated.
3. For Grok Bot, the [official guide](https://grok.com/guides/bot/grok-bot-101) documents browsing and [official MCP reference](https://docs.grok.com/grok-bot/mcp) documents MCP server tools. That is not evidence that Grok Bot discovers this page's WebMCP tools: no such integration has been verified. If page tools are unavailable, ask it to use the same buyer page through its browser; do not configure a nonexistent MCP endpoint. Preserve any platform confirmations. If browser access or session separation is unavailable, mark the trial blocked rather than simulate success.
4. Start the live timer when the agent receives the purchase instruction and stop when the mock delivery is visible to the user. Record agent and browser, start and end, task ID, network, transaction hash, offer and settlement amounts, manual interventions and actual confirmations. Never publish the delivery code, session cookie or signing material. Report any page timer or API timer separately; they exclude some agent interaction.
5. Within the same session, retry the same intent or use order lookup/recovery and check the task and receipt match; confirm there was no second settlement. From the other isolated session, check lookup and recovery are denied. If acceptance or payment is uncertain, recover the existing task and do not start a second order. Record an actual Dot and an actual Grok Bot trial separately; neither is complete until observed end to end.

Suggested instruction for each agent, after the test session has been prepared:

> Use the Oldubitti buyer page to obtain the Germany demo eSIM with at least 5 GB for 7 days, spending no more than 10 test USDC. Compare the offers, choose the fastest eligible one, and show its delivery and receipt. If a response is uncertain, check the same task rather than creating another order. Follow any required approval prompts.
