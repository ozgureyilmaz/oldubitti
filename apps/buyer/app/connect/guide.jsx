"use client";

import { useState } from "react";
import ProductNav from "../product-nav";
import "../product-guides.css";
import "./guide.css";

const endpoint = "https://oldubitti-mcp.solodot.workers.dev/mcp";
const demoUrl = "https://oldubitti.solodot.io/?preset=esim#demo";
const schemaUrl = "https://oldubitti.solodot.io/agents/openapi.json";
const quoteRequest = "Compare the two demo eSIM offers for 5 GB in Germany for seven days. My budget is 10 test USDC including fees. Show each total and delivery estimate, then tell me which eligible seller is fastest. Quotes only.";
const clients = {
  "Grok Bot": {
    instruction: "paste this into a Grok Bot chat and send it.",
    prompt: `Use Oldubitti’s get_quotes tool if connected, or open ${demoUrl} and select “compare offers”. ${quoteRequest}`,
  },
  Muse: {
    instruction: "send this in a Muse chat. if asked, review the read-only connector.",
    prompt: `Connect to Oldubitti using this read-only OpenAPI schema: ${schemaUrl}. If a connector is unavailable, open ${demoUrl} and select “compare offers”. ${quoteRequest}`,
  },
  Dots: {
    instruction: "paste this into a chat with your dot and send it.",
    prompt: `Open ${demoUrl} in your browser and select “compare offers”. ${quoteRequest}`,
  },
  other: {
    instruction: "after connecting, paste this into your agent’s chat and send it.",
    prompt: `Use Oldubitti’s get_quotes tool. ${quoteRequest}`,
  },
};

function CopyText({ text, label, technical = false }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("select the text above and copy it manually");
    }
  }
  return <div className="connect-copy">
    {technical ? <code className="connect-url">{text}</code> : <blockquote>{text}</blockquote>}
    <button className={technical ? "text-button" : "quote-action"} type="button" onClick={copy}>{label}</button>
    <span role="status" className="copy-note">{status}</span>
  </div>;
}

export default function ConnectGuide() {
  const [selected, setSelected] = useState("Grok Bot");
  const client = clients[selected];

  return <main className="shell product-shell guide">
    <ProductNav active="connect" />
    <header className="intro guide-intro">
      <h1>connect your agent</h1>
      <p className="intro-copy">get your first quote from two demo sellers. no wallet or sign-in required.</p>
    </header>

    <section className="guide-step guide-row connect-picker" aria-labelledby="choose-title">
      <div className="connect-choices">
        <h2 id="choose-title">choose your agent</h2>
        <div className="client-switch" role="group" aria-labelledby="choose-title">
          {Object.keys(clients).map(name => <button type="button" key={name} aria-pressed={selected === name} onClick={() => setSelected(name)}>{name}</button>)}
        </div>
      </div>
      <div className="guide-content">
        {selected === "other" && <div className="connect-endpoint">
          <p>add this URL in your agent’s MCP settings. choose Streamable HTTP and leave authentication empty.</p>
          <CopyText text={endpoint} label="copy MCP URL" technical />
        </div>}
        <p className="connect-instruction">{client.instruction}</p>
        <CopyText key={selected} text={client.prompt} label="copy request" />
      </div>
    </section>

    <section className="guide-step guide-row connect-result" aria-labelledby="result-title">
      <h2 id="result-title">your first quote</h2>
      <div className="guide-content">
        <p>look for two seller names, prices including fees, and estimated delivery times. your agent should identify the fastest offer within your budget.</p>
        <a href="/try">check the offers in the demo →</a>
      </div>
    </section>

    <section className="guide-step guide-row connect-result" aria-labelledby="checkout-title">
      <h2 id="checkout-title">set up spending</h2>
      <div className="guide-content">
        <p>connect your wallet on Avalanche Fuji to create a personal vault, fund it with test USDC, and choose how much your agent may spend. you can revoke its grant and withdraw available funds.</p>
        <a href="/spending">open your spending setup →</a>
        <p className="guide-note">for an invited purchase from the shared demo vault, <a href="/try?rehearsal=1#payment">open the demo session</a>.</p>
      </div>
    </section>

    <details className="connector-details connect-more">
      <summary>connector details and invited checkout</summary>
      <p>For a reusable connection, add the public MCP endpoint to a compatible client. Muse can also import the OpenAPI schema.</p>
      {selected !== "other" && <CopyText technical text={endpoint} label="copy MCP URL" />}
      <p>For Claude Code:</p>
      <CopyText technical text={`claude mcp add --transport http oldubitti ${endpoint}`} label="copy command" />
      <div className="source-links"><a href="/agents/spec.md">agent spec</a><a href="/agents/openapi.json">OpenAPI schema</a><a href="/agents/connector.mjs" download>JavaScript connector</a></div>
      <p>Purchases require an invitation and a funded test vault. The private connector lets your agent follow the original order through delivery.</p>
      <div className="source-links"><a href="https://github.com/ozgureyilmaz/oldubitti/tree/master/packages/agent-mcp#invited-test-checkout">invited setup</a><a href="/try?rehearsal=1#demo">open invited session</a></div>
      {selected === "Grok Bot" && <p><a href={`grokbot://app/v1/prompt?text=${encodeURIComponent(client.prompt)}`}>open this request in Grok Bot ↗</a></p>}
      {selected === "Dots" && <p><a href="https://chatgpt.com/dots">open Dots ↗</a></p>}
    </details>
  </main>;
}
