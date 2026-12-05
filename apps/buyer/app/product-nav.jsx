const sections = [
  ["01", "home", "home", "/home"],
  ["02", "demo", "try the demo", "/try"],
  ["03", "connect", "connect your agent", "/connect"],
  ["04", "sell", "sell with oldubitti", "/sell"],
  ["05", "docs", "docs", "/docs"],
  ["06", "github", "github", "https://github.com/ozgureyilmaz/oldubitti"],
];

export default function ProductNav({ active }) {
  return (
    <nav className="product-nav" aria-label="Main navigation">
      {sections.map(([number, key, label, href]) => (
        <a
          key={key}
          href={href}
          aria-current={active === key ? "page" : active === "spending" && key === "connect" ? "location" : undefined}
        >
          <span>{number}</span>{" "}{label}
        </a>
      ))}
    </nav>
  );
}
