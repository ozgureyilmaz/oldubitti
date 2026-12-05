import ProductNav from "../product-nav";
import "../product-guides.css";
import "./spending.css";
import Spending from "./spending";

export const metadata = {
  title: "set up spending · oldubitti",
  description: "Create your own Avalanche Fuji vault, fund it with test USDC and set a spending limit for your agent."
};

export default function SpendingPage() {
  return (
    <main className="shell product-shell guide spending">
      <ProductNav active="spending" />
      <header className="intro guide-intro">
        <h1>set up spending<span>.</span></h1>
        <div>
          <p className="intro-copy">Let your agent spend test USDC from a vault you control. Connect a wallet, add test funds, then choose your agent’s limits and approved sellers.</p>
          <nav className="intro-actions guide-jumps" aria-label="Spending setup links">
            <a href="#wallet-title">Connect a wallet</a>
            <a href="#test-funds">Get test funds</a>
          </nav>
        </div>
      </header>
      <Spending />
      <section id="test-funds" className="guide-step spending-step" aria-labelledby="test-funds-title">
        <h2 id="test-funds-title">get test funds</h2>
        <div>
          <p>On Avalanche Fuji, you need test AVAX to cover network fees and test USDC to fund your vault. Request both for the wallet you connect above.</p>
          <div className="source-links"><a href="https://build.avax.network/console/primary-network/faucet">Get test AVAX ↗</a><a href="https://faucet.circle.com/">Get test USDC ↗</a></div>
        </div>
      </section>
    </main>
  );
}
