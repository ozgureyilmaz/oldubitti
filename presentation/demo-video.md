# Oldubitti

**Kişisel AI agent'ına (Grok Bot, Muse, Dots, Hermes gibi) ne istediğini, ne zamana kadar ve bütçeni söyle. Oldubitti uygun tekliflerde aynı anda checkout'a ilerler, ilk ulaşanla tek siparişi tamamlar ve makbuzu getirir.**

Özgür Eryılmaz · 4Vision × Team1 Türkiye DeFi Hackathon

## Personal AI agents are the next interface

İnsanlar ne istediğini agent'ına tek cümleyle söyleyecek, adımları agent yürütecek. Oldubitti bu vizyonun satın alma katmanı.

Agent ödemeleri için altyapı zaten oluşuyor. **x402** (Coinbase) ve **MPP** (Stripe ve Tempo) agent'ın bir isteğe karşılık ödeme yapmasını sağlıyor ve x402 Avalanche'ta çalışıyor. Ama ikisi de ödemenin kendisine odaklanıyor. x402 spesifikasyonu bütçe ve oturum yönetimini kapsam dışı bırakıyor, MPP de agent'ın o harcamaya yetkili olup olmadığını çözmüyor. Oldubitti x402'yi altyapı olarak kullanıyor ve eksik kalan kısmı ekliyor: baştan verilen görev bütçesi, birden fazla satıcıda eş zamanlı checkout ve tek ödeme. [x402 spesifikasyonu](https://github.com/x402-foundation/x402/blob/main/specs/x402-specification-v2.md) · [MPP](https://mpp.dev/overview)

| Agentic commerce sinyali | Kaynak |
| --- | --- |
| Stripe Link üzerinden agent satın alımları bir ayda **38 katına** çıktı | [Stripe](https://stripe.com/blog/helping-personal-agents-shop-more-intelligently-and-reliably-with-link) |
| Kişisel agent kullananların **%19'u** agent'ını siparişi tamamlamada kullanıyor | [Salesforce](https://www.salesforce.com/news/stories/ai-first-holiday/) |
| Katılımcıların **%73'ü** agent'ına ödeme bilgisini vermekten rahatsız | [Salesforce](https://www.salesforce.com/news/stories/ai-first-holiday/) |

## Problem: güven ve hız

- **Güven.** Kullanıcı agent'ına para harcatmaya güvenmiyor. Ya kartını tamamen veriyor ya da son adımı kendisi yapıyor.
- **Hız.** Acil ihtiyaçlarda (inişte internet, bu gece bir oda, 20 dakikada bir transfer) kart ödemesi, onay adımları ve satıcı gecikmesi zaman kaybettiriyor.

## Çözüm

- **Güveni görev bütçesiyle çözüyoruz.** Kullanıcı agent'a baştan bir görev bütçesi verir: görev başı limit, toplam limit, yetkili satıcılar ve süre. Bunlar Avalanche'taki kasada tanımlı, agent sınırı aşamaz ve tek sipariş verir.
- **Hızı eş zamanlı checkout, stablecoin ve Avalanche ile çözüyoruz.** Agent ürünleri önermekle ve onay beklemekle kalmaz, uygun tekliflerin hepsinde aynı anda checkout'a ilerler, ilk ulaşanda tamamlar. Ödeme USDC ile Avalanche'ta saniyeler içinde kesinleşir, satıcı zincirden doğrulayıp hemen teslim eder.

## Canlı demo

Kullanım örneği: inmeden önce eSIM almak.

> Almanya’ya uçuşum birazdan, inince internetsiz kalmak istemiyorum. OlduBitti’yi kullanarak Almanya’da 7 gün geçerli, en az 5 GB’lık bir eSIM al. Tüm ücretler dahil 10 test USDC’yi geçme. Bu bütçede en hızlı teslim edileni seç ve makbuzu göster.

| Teklif | Toplam | Simüle teslim | Sonuç |
| --- | ---: | ---: | --- |
| **Hızlı Hat** | **9,50 test USDC** | **3 sn** | **Checkout'a ilk ulaştı** |
| Ekonomik Hat | 8,50 test USDC | 8 sn | Uygun |

Talimattan teslim mesajına **yaklaşık 27 saniye**. Satıcıya **9,00**, platforma **0,50** test USDC gitti. Satıcılar ve eSIM teslimi simülasyon. [Demoyu aç ↗](https://oldubitti.solodot.io/?preset=esim#demo)

## Avalanche'ta ne oluyor?

```mermaid
flowchart TD
    U["Kullanıcı: ihtiyaç, bütçe, son tarih"] --> V["Avalanche kasası<br/>x402 ile 20 USDC, görev bütçesi"]
    V -->|"10 USDC ayır"| A["Kişisel agent"]
    A -->|"Eş zamanlı checkout"| S1["Satıcı A"]
    A -->|"Eş zamanlı checkout"| S2["Satıcı B"]
    S1 --> F["Checkout'a ilk ulaşan"]
    S2 -.->|"İptal"| X["Bırakılır"]
    F --> P["Tek ödeme: 9,00 satıcı + 0,50 platform"]
    P --> D["Satıcı zincirden doğrular, kodu verir"]
    D --> R["Makbuz kullanıcıya"]
    P -.->|"Kalan bütçe"| V
```

| Adım | Fuji işlemi |
| --- | --- |
| Kasa x402 ile fonlandı | **20 test USDC** · [işlem](https://build.avax.network/explorer/fuji/c-chain/tx/0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc) |
| Görev bütçesi ayrıldı | **10 test USDC** · [işlem](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) |
| Tek ödeme | **9,00 satıcı + 0,50 platform** · [makbuz](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5) |

Agent tek teklif seçip beklemek yerine uygun tekliflerde aynı anda ilerler, checkout'a ilk ulaşanda işlemi tamamlar ve diğerlerini bırakır. Ödeme tek sefer yapılır. Satıcı yanıt vermezse agent ikinci ödemeyi açmaz, önce ilk siparişi sorgular. Kullanılmayan bütçe kasaya döner. [Kasa kodu](../contracts/src/OldubittiVault.sol)

## Sırada ne var?

- **Daha fazla agent:** MCP üzerinden her kişisel agent'ın Oldubitti'yi kullanabilmesi.
- **Daha fazla satıcı:** Gerçek tedarikçilerin x402 ile Oldubitti'ye bağlanması. Satıcı katılım sayfası ilk adım olarak yayında.
- **Daha fazla kategori:** eSIM ilk örnek. Sırada zamanın önemli olduğu her satın alma var: bu gece bir oda, 20 dakikada bir transfer, son dakika bileti.
- **Pilot:** İlk gerçek siparişlerde teslim süresini, ilk denemede tamamlanma oranını ve ödeme isteğini ölçmek. Gelir, başarılı sipariş başına küçük bir ücret.
- **Mainnet:** Aynı kasa Fuji'den Avalanche C-Chain'e, gerçek USDC ile.

[Agent'ını bağla](https://oldubitti.solodot.io/connect) · [Satıcı olarak katıl](https://oldubitti.solodot.io/sell)
