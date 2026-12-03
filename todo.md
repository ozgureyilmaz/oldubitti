# Oldubitti · Katılımcı yapılacaklar listesi

**Son teslim 5 Aralık 2026 Cumartesi, saat 16.30 (İstanbul).** Saat, takım sayfasındaki proje teslimi için geçerli.

## Ön hazırlık

- [ ] Özel takım sayfanda **1. adım** kaydedilmediyse yerel ön hazırlık taslağındaki yanıtları gir ve “Formu kaydet” düğmesine bas. Track olarak **Payments & Stablecoin Finance** seç. 5. alana Avalanche ve Fuji’de ilk geliştirme deneyimin olduğunu yaz, 7. alanı boş bırak. Kickoff’ta cuma sabahı mentor eşleşmesi için bu yanıtların kullanılacağı belirtildi.
- [ ] Repo biçimini organizatörle netleştir. Bu repo bağımsız olarak açıldı. Kickoff mesajında şablona uyumun yeterli olduğu, yazılı rehberde ise fork gerektiği belirtiliyor. Sorulacak soru: “Oldubitti resmî şablonun dosyalarını ve README yapısını kullanıyor. Bu repo linkini olduğu gibi teslim edebilir miyim?”

## Pazar ihtiyacı ve sunum

- [ ] Agentic commerce talebindeki değişimi gösteren tweetleri ve veri kaynaklarını paylaş. Sunumun “Neden şimdi?” bölümünde kullanacağımız her sayı için ilk kaynağı, ölçülen davranışı (ajan yönlendirmesi, tamamlanan sipariş veya harcama) ve karşılaştırılan dönemleri doğrulayalım. Oldubitti’nin çok satıcılı satın alma akışına doğrudan ihtiyaç gösteren kullanıcı örneklerini de [pilot bulgularıyla](docs/plans/06-scoring-pilot-and-submission.md) birlikte değerlendirelim.

## Fuji hazırlığı

- [x] Kasa sahibi MetaMask hesabını Avalanche Fuji C-Chain üzerinde doğruladı (43113).
- [x] Sahip hesabında gas için test AVAX ve prova için 20 test USDC doğrulandı.
- [x] OldubittiVault dağıtıldı. Kaynak kodu Sourcify ve gezginde doğrulandı. [Dağıtım makbuzu](https://testnet.snowtrace.io/tx/0x3534a882a43a739d414d91dc5f3f4499b8c6fd75aa70f11aa37630b96d5a97ad)
- [ ] MetaMask’ta 20 test USDC için x402 fonlamasını incele. Hedef, dağıtılan `0x683E7e563e516F28dAD42d4929C89e11E32f4a75` kasası. Mevcut ödeme sonucunu aynı oturumdan kontrol et ve doğrulanmış makbuzu kaydet.
- [ ] Ajanın test AVAX gas bakiyesini kontrol et. İki satıcıya yönelik yetkinin süre sonunu, görev başına 10 ve toplam 20 test USDC sınırını incele. İmzadan sonra zincirdeki yetkiyi doğrula. [Canlı prova ayarları](live-demo/hosted.md)
- [ ] Sahne günü yetkinin kalan süresini, cüzdan gas bakiyesini ve kasanın harcanabilir bakiyesini yeniden kontrol et.

## Kişisel ajan ve demo

- [ ] Kendi Dot oturumunda Oldubitti sayfasını aç. [Demo bağlamını](docs/plans/05-dot-setup-and-live-demo.md#presenter-preflight) önceden yükle, sunulan site izinlerini incele ve salt okunur teklif çağrısını dene. Dot tek komutluk test alımını tamamlayamıyorsa aynı akışı Grokbot hesabında desteklenen bir bağlantıyla prova et.
- [ ] Bir prova yap. Dot’tan “Almanya için yedi günlük, en az 5 GB internet al. Tüm ücretler dahil 10 test USDC’yi geçme” diye iste. Mesajdan sonra yeni talimat, cüzdan imzası veya tıklama gerekip gerekmediğini kaydet. İlk satıcı kesin reddettiğinde diğerine geçişi, tek Fuji tahsilatını ve test kodunu gör. Tek komutlu canlı akış için provayı bu ölçütlerle geçen ajanı kullan.
- [ ] **En fazla 2 dakika 30 saniyelik** demo videosunu kaydet. Kullanıcı isteğini, seçilen teklifi, satıcı ve platform paylarını ve Fuji’deki işlemi göster. eSIM mağazalarının ve kurulum kodunun simülasyon olduğunu söyle. Videoyu yayımla ve bağlantıyı oturum açmadan izleyebildiğini kontrol et.

## Teslim ve jüri

- [ ] Final metnini onayla. Takım sayfasındaki tek cümlelik tanım en fazla 160 karakter ve oylama listesinde görünecek. [README](README.md) ile [teslim manifestindeki](hackathon.json) ekip bilgilerini, AI kullanım açıklamasını ve simülasyon olarak belirtilen parçaları demoda gerçekten kullandıklarınla karşılaştır.
- [ ] **5 Aralık saat 16.30’dan önce** özel takım sayfandaki **2. adımı** tamamla. Proje adı, tek cümlelik tanım, açıklama, kabul edilen repo bağlantısı, herkese açık video ve canlı demo adresini gir. Bağlantıları son kez açıp “Projeyi teslim et” düğmesine bas. Teslimde hata fark edersen kapanıştan önce organizatöre yaz.
- [ ] Arkhaus’taki iki dakikalık jüri soru-cevabı için şu yanıtları prova et: İlk kullanıcı kim? Kim hangi işlem için ücret öder? İki satıcı aynı görev için tahsilat isterse Fuji kontratı ne yapar? Hackathondan sonra ilk pilotu kiminle denemek istiyorsun ve önümüzdeki üç ay ne kadar zaman ayırabilirsin?

[Resmî hackathon rehberi](https://hackathon.4visiontalks.com/HACKATHON.md) · [Katılımcı rehberi](docs/PARTICIPANT_GUIDE.md)
