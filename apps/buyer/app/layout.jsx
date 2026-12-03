import './style.css';
export const metadata = {title: 'Oldubitti · Satın alma', description: 'Ürün ve hizmetler için süre ve bütçe sınırıyla satın alma.'};
export default function Layout({children}) {
  return <html lang="tr"><body>{children}</body></html>;
}
