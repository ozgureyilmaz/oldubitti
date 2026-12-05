# Oldubitti

**Kişisel AI agent’ına neye ihtiyacın olduğunu, ne zamana kadar gerektiğini ve bütçeni söyle. Oldubitti uygun teklifleri karşılaştırır, verdiğin yetkiyle tek siparişi tamamlar ve makbuzu getirir.**

Özgür Eryılmaz · 4Vision × Team1 Türkiye DeFi Hackathon

## Personal AI agents are the next interface

Vizyonumuz, insanların günlük işlerini kişisel AI agent’larına tek cümleyle tarif edebilmesi. Kullanıcı sonucu ve sınırları belirler. Agent, uygulamalar ve satıcılar arasındaki adımları onun adına yürütür. Oldubitti bu vizyonun satın alma tarafını kuruyor. **Agent talimatı alır, Oldubitti uygun teklifleri karşılaştırır ve kullanıcının verdiği yetkiyle siparişi tamamlar.**

Bu arayüzü **Grok Bot, Meta Muse, Dots veya Hermes Agent** gibi kişisel agent’larla düşünün. Bir sohbet açıp “Almanya’ya indiğimde internete ihtiyacım var” diyorsunuz. Canlı demoda bu isteği Grok Bot’a vereceğim.

Salesforce’un Kasım 2026’da dört ülkede 2.500’den fazla alışveriş yapan kişiyle yaptığı ankette, kişisel AI agent kullananların **%19’u** agent’ını siparişi tamamlama adımında kullandığını söyledi. [Salesforce tüketici araştırması](https://www.salesforce.com/news/stories/ai-first-holiday/)

<details>
<summary><strong>Günlük kullanımdan satın almaya</strong></summary>

- **%25’in üzerinde** · Meta, 2026 üçüncü çeyrek görüşmesinde Muse’un haftalık aktif kullanıcıları arasında alışveriş özelliğinin kullanım oranını açıkladı. [Meta çeyrek sonuçları görüşmesi, s. 8](https://s21.q4cdn.com/399680738/files/content_files/META-Q3-2026-Earnings-Call-Transcript.pdf#page=8)
- Ankete katılanların **%31’i** kişisel bir AI agent denediğini söyledi. Kişisel agent kullananların **%28’i** ona günde birden çok kez görev veriyor. [Salesforce tüketici araştırması](https://www.salesforce.com/news/stories/ai-first-holiday/)

</details>

## Canlı demo

Uçağa binmeden önce Almanya’da kullanabileceğim bir eSIM lazım. Paketi, bütçeyi ve önceliğimi tek mesajda veriyorum.

> OlduBitti’yi kullanarak Almanya için 7 günlük, en az 5 GB’lık bir eSIM al. Tüm ücretler dahil 10 test USDC’yi geçme. Koşullara uyan seçeneklerden checkout’a ilk ulaşanı tamamla ve makbuzu göster.

**[eSIM demosunu aç ↗](https://oldubitti.solodot.io/?preset=esim#demo)**

Ödeme ve harcama limiti Avalanche Fuji test ağında çalışıyor. İki satıcının teklifleri ve eSIM teslimatı simülasyon.

## Demoda neye bakıyoruz?

| Teklif | Ücretler dahil toplam | Simüle teslim tahmini | 10 test USDC bütçesinde |
| --- | ---: | ---: | --- |
| **Hızlı Hat** | **9,50 test USDC** | **3 sn** | **Checkout’a ilerleyen teklif** |
| Ekonomik Hat | 8,50 test USDC | 8 sn | Uygun |

Tek komutlu kişisel kasa demosunda, talimattan Grok Bot’un test eSIM teslimini bildirdiği mesaja **yaklaşık 27 saniye** geçti. Fuji’de **9,50 test USDC** ödendi. Satıcı **9,00**, platform **0,50** aldı. Ölçüm 4 Aralık’taki tek siparişe ait. [Demo kaydı](../live-demo/README.md#personal-vault-single-command-run--4-december-2026) · [Fuji ödeme makbuzu](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5)

<details>
<summary><strong>Bir bütçe ve bir son tarih, teklifi nasıl değiştiriyor?</strong></summary>

Bugün bir yolcu ülkeyi, veri miktarını, paket süresini ve toplam fiyatı kontrol edip ödemeyi kendi tamamlıyor. Oldubitti bu işi tek talimatta topluyor. Teslim süresi acil olduğunda hız, bütçe içinde bir seçim kriteri oluyor. Örneğin 5 dakikası ve 20 USDC bütçesi olan bir alıcı için, 12 USDC’ye 30 dakikada gelen teklif elenir ve 16 USDC’ye 2 dakikada gelen teklif seçilir. Bunlar yöntemi anlatan örnek teklifler.

**Hedef checkout akışı**

```mermaid
flowchart TD
    Buyer["Yolcu kişisel agent’ına söyler<br/>İhtiyaç · Bütçe · Son tarih"] --> Task["Oldubitti bir görev açar ve bütçeyi ayırır"]
    Task -->|"Paralel checkout hazırlığı"| A["Hızlı Hat"]
    Task -->|"Paralel checkout hazırlığı"| B["Ekonomik Hat"]
    A --> Select["Checkout’a ilk ulaşan uygun teklif"]
    B --> Select
    Select --> Pay["Fuji: tek ödeme"]
    Pay --> Delivery["Test eSIM kodu ve makbuz"]
```

Hedef akışta checkout hazırlığı iki satıcıda paralel başlar. Ülke, veri miktarı, geçerlilik süresi, bütçe ve teslim son tarihi karşılanıyorsa checkout’a ilk ulaşan teklif ödemeye ilerler. Kayıtlı demo siparişinde iki teklif paralel alındı ve Hızlı Hat daha kısa teslim tahminiyle checkout’a ilerledi. **9 test USDC** sınırında Hızlı Hat elenir ve Ekonomik Hat uygun kalır. [Karar ve kurtarma akışı](../docs/plans/02-oldubitti-purchase-engine.md)

İlk örnek seyahat eSIM’i. Benzer görevler arasında uçuş iptalinden sonra havalimanı yakınında geç girişli bir odayı bu gece için ayırtmak, son tren iptal olunca 20 dakika içinde alacak bir transfer bulmak ve sabah toplantısına yetiştirecek bir tren bileti almak var.

</details>

<details>
<summary><strong>Avalanche burada ne yapıyor?</strong></summary>

Kasa sahibi agent’ın kimliğini, yetkili satıcıları, görev başı limiti, toplam limiti ve yetkinin bitişini önceden belirler. Akıllı sözleşme görev bütçesini ayırır, imzalı teklif üzerinden ödemeyi bir kez sonuçlandırır ve ayrılan tutarın kullanılmayan kısmını serbest bırakır. Satıcı, kodu vermeden önce Fuji ödeme makbuzunu ve kendi payını doğrular.

```mermaid
flowchart TD
    Owner["Kasa sahibi"] -->|"x402 ile 20 test USDC"| Vault["Avalanche Fuji kasası"]
    Owner -->|"Görev başı 10, toplam 20 test USDC yetki"| Vault
    Agent["Yetkili agent imzalayıcısı"] -->|"10 test USDC ayır, siparişi öde"| Vault
    Vault -->|"9,00 test USDC"| Seller["Hızlı Hat"]
    Vault -->|"0,50 test USDC"| Platform["Oldubitti"]
    Seller -->|"Ödeme doğrulandıktan sonra"| Code["Test eSIM kodu"]
```

| Aşama | Fuji işlem kaydı |
| --- | --- |
| Kasa fonlama | **20,00 test USDC** · [x402 fonlama işlemi](https://build.avax.network/explorer/fuji/c-chain/tx/0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc) |
| Görev rezervasyonu | **10,00 test USDC** · [Fuji rezervasyonu](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) |
| Tek ödeme | **9,00 satıcı + 0,50 platform** · [Fuji ödeme makbuzu](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5) |

x402, kasanın önceden fonlanmasını sağladı. eSIM ödemesi ise kasanın Fuji işlemiyle yapıldı. Grok Bot siparişi başlattı. Kasa sahibinin Mac’indeki tek siparişlik imzalayıcı kasayla ve satıcılarla işlem yaptı. [Kasa kaynak kodu](../contracts/src/OldubittiVault.sol) · [Kişisel kasa kurulum ve ödeme kaydı](../live-demo/personal-vault-grok-esim.md)

</details>

<details>
<summary><strong>Hız ve hata durumlarında neyi ölçtük?</strong></summary>

| Ölçüm | Sonuç | Başlangıç ve bitiş |
| --- | ---: | --- |
| Tek komutlu kişisel kasa demosu | **~27 sn** | Komut mesajından test teslimini bildiren yanıta |
| Önceki kişisel kasa provası | **~47 sn** | Komut mesajından test kodunu içeren yanıta |
| Önceki kişisel kasa provası, imzalayıcı süresi | **16,672 sn** | Yetkilendirilmiş sipariş isteğinin Mac’e ulaşmasından satıcının test kodunun alınmasına |
| Ayrı, paylaşımlı kasa provası | **11,543 sn** | Sunucuda görevin oluşturulmasından teslimatın kaydedilmesine |

Kasalar ve izinler ölçümden önce hazırlandı. Sohbet süreleri mesaj zaman damgalarına dayanıyor. Elle satın alma karşılaştırması pilotta ölçülecek. [Kişisel kasa zaman çizelgesi](../live-demo/personal-vault-grok-esim.md#timing) · [Paylaşımlı kasa provası](fuji-rehearsal-evidence.md)

Satıcı açıkça reddederse motor aynı görevde sıradaki uygun teklifi dener. Satıcıdan yanıt gelmezse önce o siparişin durumunu sorgular ve durum belirsiz kaldığı sürece ikinci satıcıya sipariş açmaz. Yerel Anvil testinde, ilk satıcının kabul yanıtı kaybolduğunda aynı sipariş **5/5** denemede tamamlandı. Durumun belirsiz kaldığı diğer **5** denemede ikinci satıcıya sipariş açılmadı ve ödeme çıkmadı. [Yerel hata senaryoları ve sonuçları](../live-demo/README.md#local-rehearsal--3-december-2026)

</details>

<details>
<summary><strong>Neden şimdi, neden seyahat eSIM’i?</strong></summary>

| Sinyal | Oldubitti için anlamı |
| --- | --- |
| Stripe, 29 Eylül 2026’da Link üzerinden agent’ların yaptığı satın alımların önceki ay içinde **38 katına çıktığını** bildirdi. Forter kendi ağında Cyber Week 2026 siparişlerini 2025’in **202 katı** olarak ölçtü ve 2025 tabanının küçük olduğunu belirtti. Bunlar farklı dönemler ve platformlar. [Stripe](https://stripe.com/blog/helping-personal-agents-shop-more-intelligently-and-reliably-with-link) · [Forter](https://www.forter.com/blog/ai-shopping-agents-cyber-week/) | Agent’lar alışverişi tamamlamaya başladı. İlk pilotta gerçek sipariş sonucu ve teslim süresi ölçülmeli. |
| Salesforce’un dört ülkeden **2.500’ün üzerinde** alışveriş yapan kişiyle anketinde, katılımcıların **%73’ü** kişisel AI agent’ına ödeme bilgilerini vermekten rahatsız olduğunu söyledi. [Salesforce](https://www.salesforce.com/news/stories/ai-first-holiday/) | Görev başı bütçe, yetkili satıcılar ve görülebilir makbuz, kullanıcıya devrettiği yetkinin sınırını gösterir. Pilot bunun güvene etkisini ölçer. |
| Airalo, 2 Haziran 2026’da **30 milyon müşteriyi** aştığını bildirdi. Bu bir sağlayıcının müşteri sayısı. [Airalo](https://www.airalo.com/about-us/press-releases/airalo-surpasses-30-million-users) | eSIM, alıcıya teslim edilen dijital bir ürün. Ülke, veri ve süre gibi satın alma koşulları açıkça tanımlanabiliyor. |

İlk kullanıcı hipotezi, yurt dışı etkinliğine giden ve yola çıkmadan mobil verisini hazırlamak isteyen yolcu. Bir etkinlik organizatörüyle dağıtımı ve gerçek eSIM tedarikçileriyle teslimatı test etmek istiyoruz. Pilot ölçümleri, elle satın almaya kıyasla geçen süre, ilk denemede teslim oranı ve başarılı teslimat başına ücret ödeme isteği. Demo makbuzundaki **0,50 test USDC**, ücretin nasıl bölündüğünü gösteriyor. Önerilen ücret pilotta test edilecek. [Pazar kaynakları](../research/README.md) · [Pilot planı](../docs/plans/06-scoring-pilot-and-submission.md)

</details>

## Oldubitti’yi dene

[Canlı eSIM teklifleri](https://oldubitti.solodot.io/?preset=esim#demo) · [Agent’ını bağla](https://oldubitti.solodot.io/connect) · [Satıcı olarak katıl](https://oldubitti.solodot.io/sell)

**Grok Bot’a yapıştır**

```text
Almanya’ya uçuşum birazdan, inince internetsiz kalmak istemiyorum. OlduBitti’yi kullanarak Almanya’da 7 gün geçerli, en az 5 GB’lık bir eSIM al. Tüm ücretler dahil 10 test USDC’yi geçme. Bu bütçede en hızlı teslim edileni seç ve makbuzu göster.
```
