const sections = [
  ["home", "home", "/home"],
  ["demo", "try demo", "/try"],
  ["connect", "connect agent", "/connect"],
  ["spending", "spending", "/spending"],
  ["sell", "sell", "/sell"],
  ["docs", "docs", "/docs"],
  ["github", "github", "https://github.com/ozgureyilmaz/oldubitti"],
];

export default function ProductNav({ active }) {
  return (
    <nav className="product-nav" aria-label="Main navigation">
      {sections.map(([key, label, href]) => (
        <a
          key={key}
          href={href}
          aria-current={active === key ? "page" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
