"use client";

import { useState } from "react";

const endpoint = "https://oldubitti-mcp.solodot.workers.dev/mcp";
const guide = "https://github.com/ozgureyilmaz/oldubitti/tree/master/packages/agent-mcp";
const specUrl = "https://oldubitti.solodot.io/agents/spec.md";
const apiSpecUrl = "https://oldubitti.solodot.io/agents/openapi.json";
const buyerUrl = "https://oldubitti.solodot.io/?preset=esim#demo";
const quoteRequest = "Compare 5 GB of mobile data in Germany for seven days with a budget of 10 test USDC. Show the total including fees and ETA for each eligible seller. Compare only; do not place an order.";
const agents = {
  "Grok Bot": {
    path: "MCP or browser",
    detail: "Paste this into your bot. For a reusable connection, add the public MCP URL below as a Streamable HTTP custom connector without authentication.",
    prompt: `Use Oldubitti’s get_quotes tool if connected. Otherwise open ${buyerUrl} in your browser and select Compare offers. ${quoteRequest}`,
    reference: "Grok Bot MCP support", docs: "https://docs.grok.com/grok-bot/mcp"
  },
  "Muse": {
    path: "Custom Connector",
    detail: "Ask Muse to create a Custom Connector using this request. Review the two public operations it proposes. If custom connectors are unavailable in your account, Muse can try the buyer page in its browser.",
    prompt: `Create a read-only Oldubitti Custom Connector from ${apiSpecUrl}. Use get_quotes and get_status without credentials. Read ${specUrl} for amounts and seller eligibility. ${quoteRequest} If you cannot create the connector, try ${buyerUrl} in your browser.`,
    reference: "How Muse uses Custom Connectors", docs: "https://www.meta.com/en-gb/help/superintelligence/1687253048996149/"
  },
  "Dots": {
    path: "Dot’s browser",
    detail: "Send this request to your dot. It can open the buyer page on its computer. If page tools are available, it can use get_quotes directly. Keep the usual site-access approvals.",
    prompt: `Open ${buyerUrl} in your browser. Use the page’s get_quotes tool if available, or select Compare offers. ${quoteRequest}`,
    reference: "Getting started with your dot", docs: "https://help.openai.com/en/articles/20001530-getting-started-with-your-dot"
  }
};

function CopyBlock({ text, label }) {
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the text to copy");
    }
  }
  return <div className="snippet">
    <code>{text}</code>
    <button type="button" onClick={copy} aria-label={label}>{feedback === "Copied" ? "Copied" : "Copy"}</button>
    <span role="status" className="copy-feedback">{feedback === "Copied" ? "" : feedback}</span>
  </div>;
}

export default function ConnectGuide() {
  const [selected,setSelected] = useState("Grok Bot");
  const agent = agents[selected];
  return <main className="shell guide">
    <nav className="index-nav" aria-label="Navigation"><a href="/">← Oldubitti</a><a href="/#demo">Try the demo</a></nav>
    <header className="intro guide-intro">
      <h1>Connect your personal agent<span>.</span></h1>
      <p className="intro-copy">Start with a price comparison. Your agent can read Oldubitti’s offers and Fuji vault status without a wallet, login or invitation.</p>
    </header>
    <section className="guide-step" aria-labelledby="choose-title">
      <div className="chapter"><span>01</span><h2 id="choose-title">Choose your agent</h2></div>
      <div className="client-switch" role="group" aria-label="Your personal agent">
        {Object.keys(agents).map(name=><button key={name} type="button" aria-pressed={selected===name} onClick={()=>setSelected(name)}>{name}</button>)}
      </div>
      <h3 className="route-title">{agent.path}</h3>
      <p>{agent.detail}</p>
      <CopyBlock key={selected} text={agent.prompt} label={`Copy request for ${selected}`}/>
      <div className="source-links">
        {selected === "Grok Bot" && <a href={`grokbot://app/v1/prompt?text=${encodeURIComponent(agent.prompt)}`}>Open in Grok Bot →</a>}
        {selected === "Dots" && <a href="https://chatgpt.com/dots">Open Dots →</a>}
        <a href={agent.docs} target="_blank" rel="noreferrer">{agent.reference} ↗</a>
      </div>
    </section>
    <section className="guide-step" aria-labelledby="compare-title">
      <div className="chapter"><span>02</span><h2 id="compare-title">Check the first result</h2></div>
      <p>For the Germany example, Hızlı Hat offers 3-second delivery for 9.50 test USDC. Ekonomik Hat offers 8-second delivery for 8.50. Both prices include fees. Ask again with a budget of 9: only Ekonomik Hat qualifies.</p>
      <p className="guide-note">Both eSIMs are simulated. These times are seller estimates. If a tool or website is unavailable, your agent should report that instead of repeating these example prices.</p>
    </section>
    <section className="guide-step" aria-labelledby="spec-title">
      <div className="chapter"><span>03</span><h2 id="spec-title">Personal agent specification</h2></div>
      <p>Give your agent the protocol to read, or import the read-only HTTP operations into a custom connector.</p>
      <div className="source-links"><a href={specUrl}>Read the agent spec ↗</a><a href={apiSpecUrl}>OpenAPI JSON ↗</a><a href="/agents/connector.mjs" download>Download JS connector ↓</a></div>
      <details className="connector-details"><summary>MCP URL and other clients</summary>
        <p>Add this URL to any client that supports Streamable HTTP. Leave authentication empty.</p>
        <CopyBlock text={endpoint} label="Copy MCP URL"/>
        <p>Codex</p><CopyBlock text={`codex mcp add oldubitti --url ${endpoint}`} label="Copy Codex command"/>
        <p>Claude Code</p><CopyBlock text={`claude mcp add --transport http oldubitti ${endpoint}`} label="Copy Claude Code command"/>
      </details>
      <details className="connector-details"><summary>Invited checkout and recovery</summary>
        <p>An operator-issued invitation unlocks capped test purchases through the buyer page or local connector. Confirm the budget with the user. Reuse the same request ID after an interruption and look up the original receipt.</p>
        <div className="source-links"><a href={guide+"#invited-test-checkout"}>Local connector setup ↗</a><a href="/?rehearsal=1#demo">Open invited session →</a></div>
      </details>
    </section>
    <footer className="guide-footer"><a href={guide}>Source and troubleshooting ↗</a></footer>
  </main>;
}
