import ProductNav from "../product-nav";
import "../product-guides.css";

export const metadata = {
  title: "sell with oldubitti",
  description: "Connect one product to personal agents. Try the reference merchant, then arrange your first test order on Avalanche Fuji.",
};

const merchant = "https://github.com/ozgureyilmaz/oldubitti/tree/master/packages/merchant";
const contact = "ozgur@solodot.io";
const subject = encodeURIComponent("oldubitti seller integration");
const body = encodeURIComponent("store URL: \nfirst test product: \n");

export default function SellPage() {
  return (
    <main className="shell product-shell guide">
      <ProductNav active="sell" />
      <header className="intro guide-intro">
        <h1>sell with oldubitti</h1>
        <div>
          <p className="intro-copy">Let AI agents buy from your store. Start with one product and we’ll help you connect it and verify a test order on Avalanche Fuji.</p>
          <div className="intro-actions">
            <a className="connect-action" href="#merchant-contact">Start an integration <span aria-hidden="true">→</span></a>
            <a href="/try">See how buyers compare offers</a>
          </div>
        </div>
      </header>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-contact">
        <h2 id="merchant-contact">arrange your first test order</h2>
        <div className="guide-content">
          <p>Send us your store URL and the product you want to test. We’ll set up your test seller together.</p>
          <div className="source-links"><a href={`mailto:${contact}?subject=${subject}&body=${body}`}>Email your store and product →</a><span>{contact}</span></div>
        </div>
      </section>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-start">
        <h2 id="merchant-start">try the reference merchant</h2>
        <div className="guide-content">
          <p>The example store sells a simulated eSIM. Use the merchant reference for wallet, storage and local setup.</p>
          <ul className="reference-links"><li><a href={merchant}>Open the merchant reference</a></li></ul>
          <details className="guide-disclosure">
            <summary>Run the store tests locally</summary>
            <p>Requires Node.js 22.13 or later and pnpm 10.23.0.</p>
            <pre className="guide-code"><code>{`git clone https://github.com/ozgureyilmaz/oldubitti.git
cd oldubitti
pnpm install --frozen-lockfile
pnpm --filter @oldubitti/merchant test`}</code></pre>
          </details>
        </div>
      </section>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-adapter">
        <h2 id="merchant-adapter">what your store needs to do</h2>
        <div className="guide-content">
          <ol className="guide-methods">
            <li><strong>quote.</strong> Match the buyer’s requirements to your inventory. Sign an offer with the price, fees, delivery estimate and expiry.</li>
            <li><strong>reserve and check.</strong> Keep one durable order per attempt. If the agent loses the reply, let it look up the original reservation.</li>
            <li><strong>deliver.</strong> Verify the vault’s Fuji settlement for your order and payout address before returning the delivery to the buyer. Release an unpaid hold after confirming the vault’s release event.</li>
          </ol>
        </div>
      </section>

    </main>
  );
}
