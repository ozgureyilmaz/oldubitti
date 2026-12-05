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
        <p className="intro-copy">Let a personal agent request a price, reserve one product and collect delivery from your store. We help you connect your first product and run a test order together on Avalanche Fuji.</p>
      </header>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-start">
        <h2 id="merchant-start">try the reference merchant</h2>
        <div className="guide-content">
          <p>The example store sells a simulated eSIM. Run its tests from a local checkout with Node.js 22.13 or later and pnpm 10.23.0.</p>
          <pre className="guide-code"><code>{`git clone https://github.com/ozgureyilmaz/oldubitti.git
cd oldubitti
pnpm install --frozen-lockfile
pnpm --filter @oldubitti/merchant test`}</code></pre>
          <p>The tests exercise quoting, reservation and delivery. To run the store as a local service, follow the wallet, storage and environment setup in the <a href={merchant}>merchant reference</a>.</p>
        </div>
      </section>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-adapter">
        <h2 id="merchant-adapter">connect one product</h2>
        <div className="guide-content">
          <ol className="guide-methods">
            <li><strong>quote.</strong> Match the buyer’s requirements to your inventory. Sign an offer with the price, fees, delivery estimate and expiry.</li>
            <li><strong>reserve and check.</strong> Keep one durable order per attempt. If the agent loses the reply, let it look up the original reservation.</li>
            <li><strong>deliver.</strong> Verify the vault’s Fuji settlement for your order and payout address before returning the delivery to the buyer. Release an unpaid hold after confirming the vault’s release event.</li>
          </ol>
        </div>
      </section>

      <section className="guide-step product-guide guide-row" aria-labelledby="merchant-contact">
        <h2 id="merchant-contact">arrange your first test order</h2>
        <div className="guide-content">
          <p>Send your store URL and one product you want to try. We’ll review the adapter, configure your test seller and verify the first order with you.</p>
          <div className="source-links"><a href={`mailto:${contact}?subject=${subject}&body=${body}`}>request an integration →</a><span>{contact}</span></div>
        </div>
      </section>
    </main>
  );
}
