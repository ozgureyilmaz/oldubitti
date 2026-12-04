# Connect a personal agent to Oldubitti

Oldubitti has a public MCP server for comparing offers and checking its Avalanche Fuji test vault. The two participating stores sell simulated eSIMs. You can try the public tools without an account, invitation, wallet, or API key. [Interactive setup guide](https://oldubitti.solodot.io/connect)

## Personal AI agents

Start with the [personal agent specification](https://oldubitti.solodot.io/agents/spec.md). Grok Bot can use the Streamable HTTP MCP endpoint or its browser. For Muse, ask for a Custom Connector using the [public OpenAPI definition](https://oldubitti.solodot.io/agents/openapi.json); the buyer page is a fallback. For Dots, give your dot the buyer URL and a quote request. Native account availability, browser access and approval prompts depend on the host. The [setup page](https://oldubitti.solodot.io/connect) provides a ready-to-send request for each agent.

The public API also has a [small JavaScript connector](../../apps/buyer/public/agents/connector.mjs). Download it and run from a runtime with native fetch, such as Node 22 or newer:

```sh
curl -fsSLo connector.mjs https://oldubitti.solodot.io/agents/connector.mjs
node --input-type=module -e 'import {getQuotes} from "./connector.mjs"; console.log(await getQuotes({category:"esim",description:"eSIM mobile data",constraints:{country:"DE",days:7,dataGB:5}}))'
```

The connector exposes only public quote and status reads. The [HTTP contract](../../apps/buyer/public/agents/openapi.json) and [agent instructions](../../apps/buyer/public/agents/spec.md) ship with the site.

## Public connection

Use the Streamable HTTP transport with this URL:

```text
https://oldubitti-mcp.solodot.workers.dev/mcp
```

For Codex:

```sh
codex mcp add oldubitti --url https://oldubitti-mcp.solodot.workers.dev/mcp
```

For Claude Code:

```sh
claude mcp add --transport http oldubitti https://oldubitti-mcp.solodot.workers.dev/mcp
```

Start a fresh agent session. Ask: “Use Oldubitti to compare 5 GB of mobile data for seven days in Germany, within 10 test USDC. Show both prices and delivery estimates.” A successful preview today returns 9.50 and 8.50 test USDC. Offers are previews until checkout.

| Tool | Access | Purpose |
|---|---|---|
| `get_quotes` | Public | Validate mandatory requirements and return both sellers’ offers or their reasons for declining |
| `get_status` | Public | Inspect network, vault, public seller URLs and session checkout availability |
| `fulfill_purchase` | Invited local connector | Submit one user-approved task with its original request ID |
| `get_order` | Invited local connector | Read the existing task, receipt and private delivery |
| `resume_order` | Invited local connector | Continue the same authorized task after a lost response. May complete payment |

The first tool accepts this input:

```json
{"requirements":{"category":"esim","description":"eSIM mobile data","constraints":{"country":"DE","days":7,"dataGB":5}}}
```

## Personal spending vault

An owner can use [spending setup](https://oldubitti.solodot.io/spending) with their own Fuji wallet and grant an agent address bounded spending authority. An agent with its own signer can then use the [signed merchant API](https://oldubitti.solodot.io/agents/personal-spending.md). The public MCP connector provides free previews; the invitation flow below uses the shared demo vault.

## Invited test checkout

The hosted purchase demo uses limited operator-issued invitations. Use an invitation scoped to a buyer session. The vault owner prepares the grant separately. The connector does not request your signing key, hold funds or issue grants.

1. Install Node 22.13+ and pnpm 10.23. Clone and install the workspace:

   ```sh
   git clone https://github.com/ozgureyilmaz/oldubitti.git
   cd oldubitti
   pnpm install --frozen-lockfile
   ```

2. In a client supporting local MCP servers, choose **stdio** and configure the absolute paths from your machine. Run `command -v node` and `pwd` in the repository to find them. Example configuration:

   ```json
   {
     "mcpServers": {
       "oldubitti-local": {
         "command": "/absolute/path/to/node",
         "args": ["/absolute/path/to/oldubitti/packages/agent-mcp/stdio.mjs"]
       }
     }
   }
   ```

3. Supply `OLDUBITTI_INVITE` to the server process using the client’s private environment settings or secret store. Restart the connection. With no invitation the local connector also works in read-only mode. Call `get_status` and check `canPurchase` and `ready` before checkout. An invalid or expired invite cannot buy.
4. Confirm the purchase with the user. Call `fulfill_purchase` with the same `requirements`, a stable `requestId` and an integer `cap` in micro-USDC. For example, 10 test USDC is `10000000`. Keep the original task ID and request ID. On a timeout, use `get_order` or `resume_order` with the existing task. If the first reply was lost before a task ID appeared, retry the identical request ID and terms. The buyer API enforces the invitation’s task slot, spend limits and privacy scope.

## Check the integration

From the repository root:

```sh
pnpm --filter @oldubitti/agent-mcp test
node packages/agent-mcp/probe.mjs
```

The probe uses the official MCP client to initialize the hosted server, list tools, retrieve quotes, and inspect Fuji status. It performs read-only calls. If your client shows no tools, check that it supports Streamable HTTP, use the full endpoint including `/mcp`, and reconnect. Clients restricted to local processes can use the stdio configuration above for public access as well.
