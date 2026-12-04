import ProductNav from "../product-nav";
import "../product-guides.css";

export const metadata = {
  title: "docs · oldubitti",
  description: "Agent tools, merchant endpoints and Fuji settlement references for oldubitti.",
};

const repository = "https://github.com/ozgureyilmaz/oldubitti/tree/master";
const vault = "https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75";

export default function DocsPage() {
  return <main className="shell guide">
    <ProductNav active="docs" />
    <header className="intro guide-intro">
      <h1>docs</h1>
      <p className="intro-copy">Build an agent connection, integrate a store or verify a payment on Avalanche Fuji.</p>
    </header>
    <section className="guide-step product-guide" aria-labelledby="agent-reference">
      <h2 id="agent-reference">agent tools</h2>
      <p>Start with <code>get_quotes</code> and <code>get_status</code> for public offers and vault status. The invited connector also supports purchase, private receipt lookup and order recovery.</p>
      <ul className="reference-links">
        <li><a href="/agents/spec.md">agent specification</a></li>
        <li><a href="/agents/openapi.json">OpenAPI schema</a></li>
        <li><a href={repository + "/packages/agent-mcp"}>MCP setup and invited checkout</a></li>
        <li><a href="/agents/connector.mjs" download>download the JavaScript connector</a></li>
      </ul>
    </section>
    <section className="guide-step product-guide" aria-labelledby="merchant-reference">
      <h2 id="merchant-reference">merchant endpoints</h2>
      <p>Use signed quotes, durable order IDs and verified payment receipts to sell one product through your store.</p>
      <ul className="reference-links">
        <li><a href="/sell">seller integration guide</a></li>
        <li><a href={repository + "/packages/merchant"}>reference adapter and environment settings</a></li>
      </ul>
    </section>
    <section className="guide-step product-guide" aria-labelledby="settlement-reference">
      <h2 id="settlement-reference">settlement</h2>
      <p>The buyer’s vault reserves a task budget and pays the seller and platform in test USDC. Each task can settle once.</p>
      <ul className="reference-links">
        <li><a href="/spending">personal spending setup</a></li>
        <li><a href="/agents/personal-spending.md">personal agent signing guide</a></li>
        <li><a href={vault}>verified shared demo vault on Fuji</a></li>
        <li><a href="https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5">personal vault receipt · ~27 s from instruction to delivery message</a></li>
      </ul>
    </section>
  </main>;
}
