# Oldubitti personal agent specification

Version 1.0.0. Service origin: https://oldubitti.solodot.io

## First interaction

Compare eligible sellers for a user's stated constraints and budget. Public discovery is read-only and requires no credentials. The current sellers offer simulated Germany eSIMs on Avalanche Fuji testnet (43113). A returned quote does not reserve inventory, move money or activate service.

Choose one route available to the host agent:

- Remote MCP: https://oldubitti-mcp.solodot.workers.dev/mcp (Streamable HTTP, no authentication). Discover tools and call get_quotes or get_status.
- HTTP connector: https://oldubitti.solodot.io/agents/openapi.json (OpenAPI 3.1, two public operations).
- Browser: open https://oldubitti.solodot.io/?preset=esim#demo and choose “Compare offers”. Where the host exposes WebMCP, use the page's get_quotes tool. The browser UI remains usable without it.

## Request and response

For the reference request, call get_quotes with:

```json
{"requirements":{"category":"esim","description":"eSIM mobile data","constraints":{"country":"DE","days":7,"dataGB":5}}}
```

Treat every supplied constraint as mandatory. Pass an optional positive integer maxDeliverySeconds inside requirements. If the user gives a budget, compare it to sellerNet + platformFee. Amounts are integer micro-USDC (1 test USDC = 1,000,000 units). The public quote API takes requirements; the budget is applied to the returned offers. Exclude unavailable offers and those above the budget or deadline. For speed priority rank eligible offers by etaSeconds, then by total price, then by sellerId. Tell the user if no seller qualifies. Show seller, total including fees, ETA and simulation status.

Example with 10 test USDC: A totals 9.50 at 3 seconds, B totals 8.50 at 8 seconds. At 9 test USDC only B qualifies. These are quoted estimates, not measured delivery times. Report fetch/authentication errors as such rather than substituting the example.

## Approved checkout and recovery

Only an invited session on the buyer page or the local MCP connector exposes checkout. Use the owner's configured vault and allowed sellers. Ask for the user's purchase decision and follow the host's confirmation requirements. Never treat a quote request as permission to buy. Provide the exact requirements, budget cap in micro-USDC, and one stable requestId for the approved intent.

- Use fulfill_purchase for the original intent. On a missing first response, reuse the identical requestId, cap and terms.
- Use get_order(taskId) for a read-only status and receipt. The local connector's resume_order(taskId) can continue an existing purchase, including settlement or delivery.
- A definitive seller rejection can permit fallback. If acceptance or payment is uncertain, keep the existing task pending. After payment, retrieve delivery from the same order.
- Share the receipt and private delivery only with the owning session. Never ask for private keys, wallet signing phrases or funding invitations in chat.

Local invited connector: https://github.com/ozgureyilmaz/oldubitti/tree/master/packages/agent-mcp#invited-test-checkout
Human setup and platform-specific prompts: https://oldubitti.solodot.io/connect
