import ProductNav from "../product-nav";
import "../home.css";

const repository = "https://github.com/ozgureyilmaz/oldubitti/blob/master";
const explorer = "https://testnet.snowtrace.io/tx/";
const funding = explorer + "0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc";
const reservation = explorer + "0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50";
const settlement = explorer + "0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5";
const rehearsal = repository + "/live-demo/README.md#personal-vault-single-command-run--4-december-2026";

export default function HomePage() {
  return (
    <main className="shell product-shell home-shell">
      <ProductNav active="home" />
      <header id="home" className="intro">
        <div className="hero-heading">
          <h1 id="proje">oldubitti<span>.</span></h1>
          <p className="lede">give your agent a budget and a deadline.</p>
        </div>
        <div className="hero-description">
          <p className="intro-copy">Tell your AI agent what you need, what you can spend and when you need it. Oldubitti compares sellers and lets your agent pay for one order within the limits you approve.</p>
          <div className="intro-actions">
            <a className="connect-action" href="/try">compare demo offers <span aria-hidden="true">→</span></a>
            <a href="/connect">connect your agent</a>
            <a href="/sell">sell with oldubitti</a>
          </div>
          <p className="home-proof">In a personal vault rehearsal, Grok Bot reported simulated eSIM delivery in ~27 seconds. The vault paid 9.50 test USDC. <a href={settlement} target="_blank" rel="noreferrer">View personal vault Fuji receipt ↗</a></p>
        </div>
      </header>

      <section className="home-section workflow" aria-labelledby="purchase-flow">
        <div className="home-explanation">
          <h2 id="purchase-flow">the target checkout flow</h2>
          <p>When time matters, ask your agent to book an airport hotel with late check-in after a flight cancellation, arrange a station transfer after the last train is cancelled or find a replacement train ticket for a morning meeting.</p>
          <ol className="home-steps">
            <li><strong>Set the limits.</strong> Fund a personal vault with test USDC using x402. Authorize an agent, choose the sellers it can pay and set spending limits and an expiry.</li>
            <li><strong>Prepare checkout in parallel.</strong> The first checkout-ready offer that meets your requirements, budget and deadline proceeds to payment.</li>
            <li><strong>Settle one order on Fuji.</strong> The vault pays once. The seller verifies the receipt before delivering. If a seller’s reply is lost, Oldubitti checks the same order before trying another seller.</li>
          </ol>
          <a className="home-link" href="/spending">set up a spending vault →</a>
        </div>
        <figure id="purchase-overview" className="home-diagram">
          <img src="/diagrams/purchase-flow.svg" width="500" height="196" alt="Target checkout flow. Oldubitti prepares checkout across sellers in parallel, takes the first checkout-ready offer that meets the requirements, budget and deadline, then settles one order on Fuji." />
          <figcaption>The recorded Fuji run requested signed quotes in parallel and ranked eligible offers by estimated delivery time.</figcaption>
        </figure>
      </section>

      <section className="home-section" aria-labelledby="fuji-pilot">
        <header className="home-section-heading">
          <h2 id="fuji-pilot">one purchase on avalanche fuji</h2>
          <p>Single-command personal vault rehearsal · 4 December 2026. Grok Bot requested a simulated Germany eSIM with 5 GB for seven days. The owner had already funded and authorized the vault.</p>
        </header>

        <dl className="home-metrics">
          <div><dt>Instruction to Grok Bot’s delivery report</dt><dd>~27 <span>s</span></dd></div>
          <div><dt>Budget reserved for this order</dt><dd>10.00 <span>test USDC</span></dd></div>
          <div><dt>Total settled from a 10 test USDC budget</dt><dd>9.50 <span>test USDC</span></dd></div>
        </dl>

        <div className="home-settlement">
          <div>
            <table className="home-offer-table">
              <caption>Signed offers from the rehearsal</caption>
              <thead><tr><th scope="col">Seller</th><th scope="col">Est. delivery</th><th scope="col">Total <small>(test USDC)</small></th></tr></thead>
              <tbody>
                <tr><th scope="row">Hızlı Hat <small>selected</small></th><td>3 s</td><td>9.50</td></tr>
                <tr><th scope="row">Ekonomik Hat</th><td>8 s</td><td>8.50</td></tr>
              </tbody>
            </table>
            <p className="home-evidence-note">The run requested two signed quotes in parallel. Both fit the 10 test USDC budget. Hızlı Hat advanced because of its shorter simulated delivery estimate. The ~27 s measures the time from instruction to Grok Bot’s delivery report.</p>
            <nav className="home-receipts" aria-label="Personal vault Fuji rehearsal evidence">
              <a href={funding} target="_blank" rel="noreferrer">initial vault funding ↗</a>
              <a href={reservation} target="_blank" rel="noreferrer">reservation ↗</a>
              <a href={settlement} target="_blank" rel="noreferrer">settlement ↗</a>
              <a href={rehearsal} target="_blank" rel="noreferrer">full rehearsal ↗</a>
            </nav>
          </div>
          <figure id="fuji-settlement" className="home-diagram">
            <img src="/diagrams/fuji-settlement.svg" width="500" height="234" alt="Verified Fuji settlement of one order. Of the 10.00 test USDC reserved, 9.00 went to Hızlı Hat, 0.50 went to the platform and 0.50 was released back to the vault." loading="lazy" />
            <figcaption>The vault paid the seller and platform in one Fuji transaction and released the unused 0.50 test USDC.</figcaption>
          </figure>
        </div>
      </section>

      <section id="kaynak" aria-label="Integration guides" className="product-paths">
        <div className="product-path">
          <div className="chapter"><span>03</span><h2><a href="/connect">connect your agent</a></h2></div>
          <p>Connect Grok Bot, Muse, Dots or your own agent and ask for a live quote.</p>
        </div>
        <div className="product-path">
          <div className="chapter"><span>04</span><h2><a href="/sell">sell with oldubitti</a></h2></div>
          <p>Use the merchant guide to bring one product and work with us on your first test order.</p>
        </div>
      </section>
      <footer className="product-footer">
        <a href="/docs">docs</a>
        <a href="https://github.com/ozgureyilmaz/oldubitti">github ↗</a>
      </footer>
    </main>
  );
}
