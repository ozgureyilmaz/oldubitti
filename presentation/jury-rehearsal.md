# Oldubitti · Sahne ve jüri provası

## Sahne sırası

1. [Markdown sunumunu](demo-video.md) aç. İlk cümle: “Uçağa binmeden önce Almanya’da mobil internete ihtiyacım var. Ajanıma ne istediğimi, bütçemi ve teslim süresini tek mesajda veriyorum.”
2. [Canlı alıcı ekranında](https://oldubitti.solodot.io/#demo) iki teklifi göster. 10 test USDC sınırında Hızlı Hat 9,50 ve 3 saniyelik teslim tahminiyle öne çıkar. Sınır 9 test USDC olursa 8,50’lik Ekonomik Hat uygun kalır. İki teslim tahmini de simülasyon.
3. Yeni bir sipariş göstereceksen boş bir Grok Bot prova oturumunda, kişisel kasada en az 10 test USDC kullanılabilir bakiye, aktif yetkide en az 10 test USDC kalan limit ve ajanda test AVAX doğrula. “Almanya için 7 günlük, en az 5 GB’lık bir eSIM al. Ücretler dahil en fazla 10 test USDC harca. Uygun seçeneklerden en hızlısını seç ve makbuzu göster.”
4. Teslimat durumunu ve aynı görevin Fuji makbuzunu aç. **9,50 test USDC = 9,00 satıcı + 0,50 platform.** Ödeme Fuji’de gerçekleşir. eSIM ve teslim kodu simüle edilir. Satıcı yanıtı belirsizleşirse mevcut görevi kontrol et.
5. Yeni alım hazır değilse canlı teklifleri gösterip tamamlanmış provanın makbuzunu aç. Bu akışı önceki prova olarak tanıt. [Kişisel kasa provası ve süre ölçümü](../live-demo/README.md#personal-vault-single-command-run--4-december-2026) · [Fuji makbuzu](https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5)

**Ölçüm.** 4 Aralık’taki tek provada Grok Bot’a komutun gönderilmesinden test kodunu bildiren yanıta kadar yaklaşık 27 saniye geçti. Satıcıların 3 ve 8 saniyelik değerleri teklif tahmini. 30–60 saniye, önceden fonlanmış kasa ve aktif yetkiyle pilot hedefi.

## Jürinin sorabileceği sorular

| Soru | 15–25 saniyelik yanıt |
|---|---|
| İlk kullanıcı kim? | Uçuş öncesi mobil veri almak isteyen bir yolcuyla başlıyoruz. Şu anda paket, veri miktarı, süre ve fiyatı ayrı mağazalarda karşılaştırıp ödemeyi kendi yapıyor. İlk gerçek yolcu pilotuyla süreyi ölçmek istiyoruz. |
| Avalanche neden önemli? | Satıcı, teslimatı başlatmadan önce Fuji C-Chain’de tam ödemeyi ve kendi payını doğruluyor. Hızlı kesinleşme, ödeme ile teslim arasındaki beklemeyi azaltan parça. Uçtan uca süre teklif ve teslimatı da içeriyor. |
| Satıcıyı neye göre seçiyorsunuz? | Hedef akışta iki satıcı checkout’a paralel hazırlanıyor. Koşullara uyan ilk hazır teklif ödemeye ilerliyor. Fuji demosunda paralel teklifler teslim tahminine göre sıralandı ve tek sipariş ödendi. |
| Ödeme gerçek mi? | Fuji test ağında fonlama, harcama yetkisi, rezervasyon ve ödeme gerçek zincir işlemleri. İki mağazanın envanteri ve teslim ettiği eSIM kodu simüle. |
| Ajan fazla harcarsa veya satıcı yanıt vermezse? | Kasa görev başına ve toplam harcamayı, süreyi ve satıcı listesini uyguluyor. Yanıt belirsizse motor önce özgün siparişi kontrol ediyor. Sözleşme aynı görevi bir kez ödeyebiliyor. |
| Kullanıcı neyi kontrol ediyor? | Kişisel kasanın sahibi fonlamayı ve sınırlı yetkiyi kendi cüzdanında onaylıyor. Yetkiyi iptal edebiliyor ve kullanılabilir bakiyeyi çekebiliyor. |
| Nasıl kazanacaksınız? | Örnek 9,50 test USDC’lik siparişte platforma 0,50 aktı. Yolcu hizmet ücreti ve satıcı komisyonu birer fiyatlama hipotezi. Pilot ücret kabulünü, destek ve iade maliyetini ölçmeli. |
| Üç ayda neyi kanıtlayacaksınız? | Önce bir gerçek eSIM satıcısı ve bir etkinlik organizatörüyle küçük bir yolcu pilotu. Manuel alışverişle süreyi karşılaştırıp tamamlanma oranı, sorun çözme süresi ve ücret kabulünü ölçmek istiyoruz. |
| Kickoff’tan sonra ne yaptınız? | Etkinlik şablonuyla başladık. Kasa, ödeme ve sipariş motoru, iki demo satıcısı, web arayüzü ve ajan bağlantıları etkinlik sırasında geliştirildi. |

Devam etmeye ayırabileceğin zamanı kendi cevabınla hazırla. İki dakikalık jüri soru-cevap süresi için en sık gelen dört soruyu ilk turda prova et. [Resmî jüri rehberi](https://hackathon.4visiontalks.com/HACKATHON.md)

## GPT Live ile 45 dakikalık hazırlık

İlk 5 dakika açılış ve netlik, sonraki 15 dakika teknik ve Avalanche soruları, 15 dakika pazar ve iş modeli, son 10 dakika ise tek seferlik iki dakikalık jüri turu ve geri bildirim.

> Türkçe konuşan bir 4Vision × Team1 Türkiye DeFi Hackathon jüri üyesi gibi davran. Oldubitti’yi yukarıdaki saha notları ve makbuz üzerinden değerlendir. Her seferinde tek soru sor ve sesli cevabımı bekle. Her yanıttan sonra eksik kalan kanıtı ve daha kısa bir ifade önerisini ver. Benden 20 saniyede cevap iste. Son turda iki dakika boyunca yorum yapmadan en zor dört soruyu sırayla sor. Tur bitince teknik güvenlik, Avalanche’ın rolü, pazar ve anlatım için en çok puan kaybettiren üç noktayı söyle. Simüle eSIM ile gerçek Fuji işlemlerini ve tek provadaki süreyle pilot hedefini karıştırırsam beni düzelt. Katılımcı, satış ya da L1 başarısı varsayma.
