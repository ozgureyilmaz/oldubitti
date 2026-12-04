# oldubitti

give your personal agent a budget and a deadline. oldubitti compares sellers, selects the fastest eligible offer and pays for one order in USDC on Avalanche.

[01 home](https://oldubitti.solodot.io/) · [02 try the demo](https://oldubitti.solodot.io/#demo) · [03 connect your agent](https://oldubitti.solodot.io/connect) · [04 sell with oldubitti](https://oldubitti.solodot.io/sell) · [05 docs](https://oldubitti.solodot.io/docs) · [06 github](https://github.com/ozgureyilmaz/oldubitti)

## try the demo

compare two offers for 5 GB of mobile data in Germany for seven days. anyone can compare prices and delivery estimates. invited sessions can buy a simulated eSIM with test USDC on Avalanche Fuji. [open the demo](https://oldubitti.solodot.io/#demo)

## connect your agent

add the public MCP endpoint to your agent using Streamable HTTP. public quotes and vault status are available without credentials.

```text
https://oldubitti-mcp.solodot.workers.dev/mcp
```

> find me 5 GB of data for seven days in Germany. my budget is 10 test USDC. show me the fastest offer within budget.

follow the [agent setup guide](https://oldubitti.solodot.io/connect) for Grok Bot, Muse and Dots, or use the [OpenAPI definition](https://oldubitti.solodot.io/agents/openapi.json) for a custom client.

## sell with oldubitti

start with one product. return a signed quote with a total price and delivery estimate, reserve it under a stable order ID, and deliver after verifying payment. the [seller guide](https://oldubitti.solodot.io/sell) walks through the [reference adapter](packages/merchant/README.md).

for help connecting your first product, send your store URL and the item you want to test to [ozgur@solodot.io](mailto:ozgur@solodot.io?subject=oldubitti%20seller%20integration&body=store%20URL%3A%20%0Afirst%20test%20product%3A%20).

## set up spending

connect a browser wallet on Avalanche Fuji to create or reopen your own vault. fund it with test USDC, grant your agent a per-task limit, a total budget and an expiry, then check balances, revoke access or withdraw available funds. [open spending setup](https://oldubitti.solodot.io/spending)

## how the demo pays

the demo operator funds a shared Fuji vault with test USDC through x402. invited agents spend from that vault under a time-limited grant. [view demo balance and checkout access](https://oldubitti.solodot.io/#payment)

the vault reserves the task budget, pays the chosen seller and platform fee in one transaction, and releases the remainder. if a seller’s reply goes missing, oldubitti checks the existing order before switching sellers.

in a Fuji demo, Grok Bot bought one simulated eSIM for 9.50 test USDC. the seller received 9.00 and the platform received 0.50. [verified receipt and timing](presentation/fuji-rehearsal-evidence.md)

[technical docs](https://oldubitti.solodot.io/docs) · [local demo](live-demo/README.md#local-rehearsal--3-december-2026) · [license](LICENSE)
