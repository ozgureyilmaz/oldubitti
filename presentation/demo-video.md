# Oldubitti

**Kişisel ajanına neye ihtiyacın olduğunu, ne zamana kadar gerektiğini ve bütçeni söyle. Oldubitti satın alma adımlarını yürütür, tek siparişi tamamlar ve makbuzu getirir.**

Özgür Eryılmaz · 4Vision × Team1 Türkiye DeFi Hackathon

## 00:00–00:25 · Sorun

Uçağa binmeden önce Almanya’da mobil internete ihtiyacım var. Ajanım paket öneriyor, ama fiyatı, teslim süresini ve ödemeyi hâlâ mağaza mağaza takip etmem gerekiyor. Oldubitti’ye ihtiyacımı, bütçemi ve son saatimi tek mesajda veriyorum.

## 00:25–00:55 · Checkout’a ilk kim ulaşıyor?

**Hedef akış** · Ajan iki satıcıda checkout hazırlığını paralel başlatır. Paketin, toplam tutarın ve varsa son teslim saatinin uygunluğunu kontrol eder. **Checkout’a ilk ulaşan uygun teklif** ödemeye ilerler. Fuji’de tek sipariş için tek ödeme yapılır.

```mermaid
flowchart TD
    Request["Tek talimat<br/>İhtiyaç · bütçe · son tarih"] --> Start["Checkout hazırlığı paralel başlar"]
    Start --> A["Hızlı Hat"]
    Start --> B["Ekonomik Hat"]
    A --> Ready["Checkout’a ilk ulaşan uygun teklif"]
    B --> Ready
    Ready --> Pay["Fuji’de tek ödeme"]
    Pay --> Result["Teslimat ve makbuz"]
```

## 00:55–01:25 · Canlı demo ve makbuz

> Oldubitti ile Almanya için 7 günlük, en az 5 GB’lık bir eSIM al. Tüm ücretler dahil 10 test USDC’yi geçme ve makbuzu göster.

| Satıcı | Toplam | Simüle teslim tahmini | Provada sonuç |
| --- | ---: | ---: | --- |
| Hızlı Hat | 9,50 test USDC | 3 sn | **Checkout’a ilerleyen teklif** |
| Ekonomik Hat | 8,50 test USDC | 8 sn | Bütçeye uygun |

Son provada iki teklif paralel alındı. Hızlı Hat, daha kısa teslim tahminiyle checkout’a ilerledi. Grok Bot **yaklaşık 27 saniye** sonra test eSIM teslimini bildirdi. Fuji’de **9,00 test USDC** satıcıya ve **0,50** platforma gitti. Teklifler ve eSIM teslimatı simüle. [Canlı demo ↗](https://oldubitti.solodot.io/?preset=esim#demo) · [Prova kaydı](../live-demo/README.md#personal-vault-single-command-run--4-december-2026) · [Fuji makbuzu](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5)

<details>
<summary><strong>eSIM dışında nerede işe yarar?</strong></summary>

- **Uçuş iptalinden sonra otel rezervasyonu.** “Bu gece havalimanına 20 dakika mesafede, gece girişine izin veren ve 120 € altında bir oda bul. Rezervasyon onayı hazır olur olmaz tek oda ayırt.”
- **Son tren iptal olunca transfer.** “20 dakika içinde istasyondan alabilecek, 40 €’yu aşmayan bir araç ayarla. Uygun ilk kesinleşen rezervasyonu yap.”
- **Etkinliğe yetişecek alternatif bilet.** “Saat 09.00’dan önce varan ve 150 €’yu aşmayan bir tren bileti al. Uygun seçeneklerden ödemeye ilk hazır olanı tamamla.”

Bunlar hedef kullanım senaryoları. eSIM provasında 9 test USDC tavanında Hızlı Hat bütçeyi aşar ve Ekonomik Hat uygun kalır. [Demo karar ve kurtarma akışı](../docs/plans/02-oldubitti-purchase-engine.md)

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

| Aşama | Kişisel kasa provasında gerçekleşen |
| --- | --- |
| Kasa fonlama | **20,00 test USDC** · [x402 fonlama işlemi](https://build.avax.network/explorer/fuji/c-chain/tx/0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc) |
| Son provanın görev rezervasyonu | **10,00 test USDC** · [Fuji rezervasyonu](https://build.avax.network/explorer/fuji/c-chain/tx/0xdbf8d5889fb29dbae5189b902e544aa8ff9737558344df30d988018947d3fb50) |
| Son provanın tek ödemesi | **9,00 satıcı + 0,50 platform** · [Fuji ödeme makbuzu](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5) |

x402, kasanın önceden fonlanmasını sağladı. eSIM ödemesi ise kasanın Fuji işlemiyle yapıldı. Uçtan uca provada Grok Bot isteği başlattı, sahibin Mac’indeki tek siparişlik imzalayıcı kasayla ve satıcılarla işlem yaptı. [Kasa kaynak kodu](../contracts/src/OldubittiVault.sol) · [Kişisel kasa kurulum ve ödeme kaydı](../live-demo/personal-vault-grok-esim.md)

</details>

<details>
<summary><strong>Hız ve hata durumlarında neyi ölçtük?</strong></summary>

| Ölçüm | Sonuç | Başlangıç ve bitiş |
| --- | ---: | --- |
| Son tek komutlu kişisel kasa provası | **~27 sn** | Komut mesajından test teslimini bildiren yanıta |
| Önceki kişisel kasa provası | **~47 sn** | Komut mesajından test kodunu içeren yanıta |
| Önceki kişisel kasa provası, imzalayıcı süresi | **16,672 sn** | Yetkilendirilmiş sipariş isteğinin Mac’e ulaşmasından satıcının test kodunun alınmasına |
| Ayrı, paylaşımlı kasa provası | **11,543 sn** | Sunucuda görevin oluşturulmasından teslimatın kaydedilmesine |

Kasalar ve izinler ölçümden önce hazırlandı. Sohbet süreleri mesaj zaman damgalarına dayanıyor. Bunlar komuttan teslim mesajına kadar geçen prova süreleri. Checkout’a ilk ulaşana göre seçim ve elle satın alma karşılaştırması pilotta ölçülecek. [Kişisel kasa zaman çizelgesi](../live-demo/personal-vault-grok-esim.md#timing) · [Paylaşımlı kasa provası](fuji-rehearsal-evidence.md)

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

Pilot için eSIM tedarikçileri ve kişisel agent geliştiricileriyle görüşmek istiyorum.
