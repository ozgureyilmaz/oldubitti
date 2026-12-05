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
        <p className="intro-copy">create a personal vault on Avalanche Fuji, fund it with test USDC and set a spending limit for your agent.</p>
      </header>
      <Spending />
      <details className="guide-step spending-step">
        <summary>getting test funds</summary>
        <p>your owner wallet uses test AVAX to create and manage the vault. get test USDC in the same wallet, then use x402 to fund the vault you create here.</p>
        <div className="source-links"><a href="https://build.avax.network/console/primary-network/faucet">Fuji gas faucet ↗</a><a href="https://faucet.circle.com/">test USDC faucet ↗</a></div>
      </details>
    </main>
  );
}
