import './style.css';
import './product-shell.css';
export const metadata = {title: 'oldubitti · purchasing for personal agents', description: 'Give your agent a budget and a deadline. Compare seller offers, pay in USDC on Avalanche and retrieve your order.'};
export default function Layout({children}) {
  return <html lang="en"><body>{children}</body></html>;
}
