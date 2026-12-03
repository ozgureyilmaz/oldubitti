const money = value => new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2, maximumFractionDigits: 6
}).format(value / 1_000_000);
const count = value => new Intl.NumberFormat('tr-TR').format(value);

const storefronts = {
  A: {
    name: 'Hızlı Hat', theme: 'speed', mark: '↗',
    heading: 'Almanya’ya iner inmez bağlan.',
    summary: 'Kısa seyahatler için hızlı hazırlanan 5 GB eSIM.',
    plan: 'Almanya Hız Paketi', price: '9,50', net: '9,00', eta: 3
  },
  B: {
    name: 'Ekonomik Hat', theme: 'value', mark: 'e',
    heading: 'Almanya gezinde bütçe dostu internet.',
    summary: 'Bir haftalık seyahat için uygun fiyatlı 5 GB eSIM.',
    plan: 'Almanya Tasarruf Paketi', price: '8,50', net: '8,00', eta: 8
  }
};

const styles = `
:root{color-scheme:light;font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink)}
.speed{--paper:#eff4fc;--surface:#fff;--ink:#10213d;--muted:#475873;--line:#d5dfee;--accent:#1b4aab;--hero:#142c5c;--hero-ink:#fff;--hero-sub:#d7e3ff;--chip:#f5ff90;--chip-ink:#203000;--radius:10px}
.value{--paper:#f5f2e8;--surface:#fffcf3;--ink:#123b2a;--muted:#485c50;--line:#d9dfcc;--accent:#28583c;--hero:#dce8ca;--hero-ink:#153725;--hero-sub:#3b5845;--chip:#214e37;--chip-ink:#fff;--radius:24px}
a{color:inherit}a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
header{border-bottom:1px solid var(--line);background:var(--surface)}
.top,.wrap{width:min(100% - 64px,1080px);margin-inline:auto}
.top{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:72px}
.brand{display:inline-flex;align-items:center;gap:10px;font-size:21px;font-weight:730;letter-spacing:-.045em;text-decoration:none}
.mark{display:grid;place-items:center;width:33px;aspect-ratio:1;background:var(--accent);color:#fff;border-radius:8px;font-size:22px;line-height:1}
.value .mark{border-radius:50%;font:italic 25px/1 Georgia,serif}
.tag,.eyebrow{font-size:12px;font-weight:680}
.tag{color:var(--muted);padding:4px 10px;border:1px solid var(--line);border-radius:99px}
.wrap{padding-block:32px 62px}
.hero{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(220px,.65fr);gap:30px;align-items:center;padding:clamp(24px,5vw,60px);background:var(--hero);color:var(--hero-ink);border-radius:var(--radius)}
.eyebrow{letter-spacing:.07em;text-transform:uppercase;margin:0 0 12px}
.hero h1{font-size:clamp(36px,5.5vw,68px);line-height:1.03;font-weight:700;letter-spacing:-.065em;margin:0;max-width:15ch}
.value .hero h1{font:400 clamp(38px,6vw,69px)/1.01 Georgia,serif;letter-spacing:-.05em}
.hero .description{color:var(--hero-sub);margin:14px 0 0}
.plan{background:var(--surface);color:var(--ink);padding:20px 22px;border-radius:var(--radius);min-width:0}
.plan strong,.plan span{display:block}
.plan .meta{font-size:13px;color:var(--muted)}
.plan .allowance{font-variant-numeric:tabular-nums;font-size:41px;font-weight:720;line-height:1.2;letter-spacing:-.065em;margin-top:6px}
.plan .price{font-size:18px;font-weight:680;color:var(--accent);margin-top:8px}
.grid{display:grid;grid-template-columns:minmax(0,1.13fr) minmax(0,.87fr);gap:16px;align-items:start;margin-top:16px}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:24px}
.panel+.panel{margin-top:16px}
h2{font-size:20px;letter-spacing:-.03em;margin:0;font-weight:690}
.details,.finance{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px;margin:16px 0 0}
.details div,.finance div{min-width:0}
.details dt,.metric-label,.hint,.disclosure{font-size:13px;color:var(--muted)}
.details dd{margin:4px 0 0;font-weight:620}
.disclosure{border-top:1px solid var(--line);padding-top:14px;margin:19px 0 0}
.checkout{display:inline-block;margin-top:16px;padding:9px 14px;background:var(--chip);color:var(--chip-ink);font-weight:670;text-decoration:none;border-radius:7px}
.value .checkout{border-radius:99px}
.checkout:hover{text-decoration:underline}
.counts{margin:16px 0 0}
.status-row{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
.status-row dt{color:var(--muted)}
.status-row dd{margin:0;text-align:right;font-variant-numeric:tabular-nums;font-weight:640}
.hint{margin:12px 0 0}
.metric-value{font-size:24px;font-variant-numeric:tabular-nums;font-weight:680;line-height:1.3;overflow-wrap:anywhere}
.metric-value small{font-size:12px;color:var(--muted);font-weight:500}
@media(max-width:720px){.top,.wrap{width:calc(100% - 36px)}.top{min-height:62px}.wrap{padding-top:18px}.hero,.grid{grid-template-columns:1fr}.hero{gap:20px}.panel{padding:20px}}
@media(max-width:360px){.top{gap:8px}.brand{font-size:17px;gap:6px}.tag{font-size:11px;padding-inline:7px}.hero{padding:20px}}
`;

/** Render only aggregate data. Order IDs, transaction hashes and delivery codes stay private. */
export function renderDashboard({ sellerId, network, stats, quotes, statsAvailable = true, checkoutUrl }) {
  const brand = storefronts[sellerId];
  const networkText = {
    'local-anvil': 'Yerel Anvil · Fuji provası',
    fuji: 'Avalanche Fuji · Test ağı',
    'fuji-target': 'Fuji hedefi · ağ kanıtlanmadı'
  }[network] ?? 'Ağ belirtilmedi';
  const stat = (key, label, value) =>
    `<div class="status-row"><dt>${label}</dt><dd data-stat="${key}">${statsAvailable ? count(value) : '—'}</dd></div>`;
  const total = value => statsAvailable ? money(value) : '—';

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${brand.name} · Almanya eSIM</title>
  <style>${styles}</style>
</head>
<body class="${brand.theme}">
<header>
  <div class="top">
    <a class="brand" href="/" aria-label="${brand.name} ana sayfa"><span class="mark" aria-hidden="true">${brand.mark}</span>${brand.name}</a>
    <span class="tag">${networkText}</span>
  </div>
</header>
<main class="wrap">
  <section class="hero" aria-labelledby="hero-title">
    <div>
      <p class="eyebrow">eSIM mağazası · Simülasyon</p>
      <h1 id="hero-title">${brand.heading}</h1>
      <p class="description">${brand.summary}</p>
    </div>
    <div class="plan">
      <strong>${brand.plan}</strong>
      <span class="allowance">5 GB</span>
      <span class="meta">Almanya · 7 gün</span>
      <span class="price">${brand.price} test USDC</span>
    </div>
  </section>
  <div class="grid">
    <div>
      <section class="panel" aria-labelledby="offer-title">
        <h2 id="offer-title">Paket ve teslimat</h2>
        <dl class="details">
          <div><dt>Tahmini hazırlık</dt><dd>${brand.eta} saniye</dd></div>
          <div><dt>Satıcıya ayrılan</dt><dd>${brand.net} test USDC</dd></div>
        </dl>
        <p class="disclosure">Test eSIM kodu mobil hizmeti etkinleştirmez.</p>
        ${checkoutUrl ? `<a class="checkout" href="${checkoutUrl}">Oldubitti’de teklif al</a>` : ''}
      </section>
      <section class="panel" aria-labelledby="revenue-title">
        <h2 id="revenue-title">Doğrulanmış ödemeler</h2>
        <div class="finance">
          <div><div class="metric-label">Toplam satıcı payı</div><div class="metric-value" data-stat="verifiedNet">${total(stats.verifiedNet)} <small>USDC</small></div></div>
          <div><div class="metric-label">Teslim edilenlerin payı</div><div class="metric-value" data-stat="deliveredNet">${total(stats.deliveredNet)} <small>USDC</small></div></div>
        </div>
      </section>
    </div>
    <section class="panel" aria-labelledby="activity-title">
      <h2 id="activity-title">Sipariş özeti</h2>
      <dl class="counts">
        ${stat('quotes','Verilen teklifler',quotes)}
        ${stat('accepted','Kabul edilen siparişler',stats.accepted)}
        ${stat('rejected','Reddedilen istekler',stats.rejected)}
        ${stat('unverified','Ödemesi henüz doğrulanmayan',stats.unverified)}
        ${stat('paidPending','Ödendi · teslim bekliyor',stats.paidPending)}
        ${stat('delivered','Teslim edilen',stats.delivered)}
        ${stat('expired','Serbest bırakılan',stats.expired)}
      </dl>
      <p class="hint">Kabul sayısına daha sonra serbest bırakılan rezervasyonlar dahildir.</p>
    </section>
  </div>
</main>
</body>
</html>`;
}
