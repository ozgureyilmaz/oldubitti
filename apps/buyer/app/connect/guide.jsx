"use client";

import { useState } from "react";

const endpoint = "https://oldubitti-mcp.solodot.workers.dev/mcp";
const guide = "https://github.com/ozgureyilmaz/oldubitti/tree/master/packages/agent-mcp";
const prompt = "Use Oldubitti to compare offers for 5 GB of mobile data in Germany for seven days. My budget is 10 test USDC. Show the total price and estimated delivery time for each seller.";
const setups = {
  "Codex": {
    detail: "Run this in your terminal, then start a new Codex chat.",
    code: `codex mcp add oldubitti --url ${endpoint}`
  },
  "Claude Code": {
    detail: "Run this in your terminal, then open Claude Code and check /mcp.",
    code: `claude mcp add --transport http oldubitti ${endpoint}`
  },
  "Remote URL": {
    detail: "In your agent’s MCP settings, add a server named oldubitti. Choose Streamable HTTP and paste this URL. Leave authentication empty.",
    code: endpoint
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
  const [selected,setSelected] = useState("Codex");
  const setup=setups[selected];
  return <main className="shell guide">
    <nav className="index-nav" aria-label="Navigation"><a href="/">← Oldubitti</a><a href="/#demo">Try the demo</a></nav>
    <header className="intro guide-intro">
      <h1>Connect your agent<span>.</span></h1>
      <p className="intro-copy">Give your agent access to merchant offers and the Fuji vault status. Public tools work immediately, without a wallet or an invitation.</p>
    </header>
    <section className="guide-step" aria-labelledby="install-title">
      <div className="chapter"><span>01</span><h2 id="install-title">Add the connection</h2></div>
      <div className="client-switch" role="group" aria-label="Your MCP client">
        {Object.keys(setups).map(name=><button key={name} type="button" aria-pressed={selected===name} onClick={()=>setSelected(name)}>{name}</button>)}
      </div>
      <p>{setup.detail}</p><CopyBlock key={selected} text={setup.code} label="Copy connection settings"/>
    </section>
    <section className="guide-step" aria-labelledby="try-title">
      <div className="chapter"><span>02</span><h2 id="try-title">Get your first quote</h2></div>
      <p>Send this to your agent. It should call <code>get_quotes</code> and return two simulated offers: 9.50 and 8.50 test USDC, including fees.</p>
      <CopyBlock text={prompt} label="Copy example prompt"/>
      <p className="guide-note">To check the network, ask your agent to call <code>get_status</code>. It returns the vault address and balance on Avalanche Fuji (43113).</p>
    </section>
    <section className="guide-step" aria-labelledby="checkout-title">
      <div className="chapter"><span>03</span><h2 id="checkout-title">Enable invited checkout</h2></div>
      <p>Have a private purchase invitation? Run the local MCP connector and supply the invitation through your client’s secret settings. Your agent can then submit an approved request and retrieve the same order after an interruption.</p>
      <div className="source-links"><a href={guide+"#invited-test-checkout"}>Local connector setup ↗</a><a href="/?rehearsal=1#demo">Use an invitation in the browser →</a></div>
    </section>
    <footer className="guide-footer"><a href={guide}>Connector source and troubleshooting ↗</a></footer>
  </main>;
}
