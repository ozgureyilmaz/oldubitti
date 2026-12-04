# Oldubitti · Katılımcı yapılacaklar listesi

**Son teslim 5 Aralık 2026 Cumartesi, saat 16.30 (İstanbul).** Saat, takım sayfasındaki proje teslimi için geçerli.

## Ön hazırlık

- [ ] Özel takım sayfanda **1. adım** kaydedilmediyse yerel ön hazırlık taslağındaki yanıtları gir ve “Formu kaydet” düğmesine bas. Track olarak **Payments & Stablecoin Finance** seç. 5. alana Avalanche ve Fuji’de ilk geliştirme deneyimin olduğunu yaz, 7. alanı boş bırak. Kickoff’ta cuma sabahı mentor eşleşmesi için bu yanıtların kullanılacağı belirtildi.
- [x] Public repo teslim için yeterli. Teslim bağlantısı [ozgureyilmaz/oldubitti](https://github.com/ozgureyilmaz/oldubitti).

## Pazar ihtiyacı ve sunum

- [x] Markdown sunumu, sahne akışı ve jüri sorularını hazırla. [Sunum](presentation/demo-video.md) · [Jüri provası](presentation/jury-rehearsal.md)
- [ ] GPT Live’da 45 dakika çalış. Son turu iki dakikalık, kesintisiz jüri soru-cevap olarak prova et.

- [ ] Agentic commerce talebindeki değişimi gösteren tweetleri ve veri kaynaklarını paylaş. Sunumun “Neden şimdi?” bölümünde kullanacağımız her sayı için ilk kaynağı, ölçülen davranışı (ajan yönlendirmesi, tamamlanan sipariş veya harcama) ve karşılaştırılan dönemleri doğrulayalım. Oldubitti’nin çok satıcılı satın alma akışına doğrudan ihtiyaç gösteren kullanıcı örneklerini de [pilot bulgularıyla](docs/plans/06-scoring-pilot-and-submission.md) birlikte değerlendirelim.

## Fuji hazırlığı

- [x] Kasa sahibi MetaMask hesabını Avalanche Fuji C-Chain üzerinde doğruladı (43113).
- [x] Sahip hesabında gas için test AVAX ve prova için 20 test USDC doğrulandı.
- [x] OldubittiVault dağıtıldı. Kaynak kodu Sourcify ve gezginde doğrulandı. [Dağıtım makbuzu](https://testnet.snowtrace.io/tx/0x3534a882a43a739d414d91dc5f3f4499b8c6fd75aa70f11aa37630b96d5a97ad)
- [x] Paylaşılan kasa ve kişisel prova kasası ayrı x402 işlemleriyle 20 test USDC aldı. [Makbuzlar](README.md#32-transactions-the-demo-shows)
- [x] Fuji’de ajan gas bakiyesi, sınırlı harcama yetkisi ve Grok Bot satın alma makbuzları doğrulandı. [Kişisel kasa provası](live-demo/personal-vault-grok-esim.md)
- [ ] Sahne günü yetkinin kalan süresini, cüzdan gas bakiyesini ve kasanın harcanabilir bakiyesini yeniden kontrol et.

## Kişisel ajan ve demo

- [x] Grok Bot, kişisel kasada tek komutla Fuji üzerinden 9,50 test USDC’lik simüle eSIM siparişini tamamladı. Komuttan teslim mesajına yaklaşık 27 saniye geçti. [Prova kanıtı](live-demo/README.md#personal-vault-single-command-run--4-december-2026)
- [ ] Yeni canlı satın alma gösterilecekse sahne öncesinde güncel grant ve boş bir prova oturumu ile akışı kontrol et.
- [ ] **En fazla 2 dakika 30 saniyelik** demo videosunu kaydet. Kullanıcı isteğini, seçilen teklifi, satıcı ve platform paylarını ve Fuji’deki işlemi göster. eSIM mağazalarının ve kurulum kodunun simülasyon olduğunu söyle. Videoyu yayımla ve bağlantıyı oturum açmadan izleyebildiğini kontrol et.

## Ürün ve dağıtım

- [x] Ajan bağlantısı, satıcı entegrasyonu ve kişisel fonlama rehberlerini canlıda doğrula. [Connect](https://oldubitti.solodot.io/connect) · [Docs](https://oldubitti.solodot.io/docs) · [Spending](https://oldubitti.solodot.io/spending)
- [ ] Yeni arayüzü ve P1 düzeltmelerini ayrı ayrı incele. Onaylanan sürümü GitHub’a al. Worker dağıtımı yapılacaksa davet eşlemesini ve bekleyen siparişleri önce kontrol et. [Fuji dağıtım notu](live-demo/fuji.md)
- [ ] Ayrı Avalanche L1 çalışması. Zincir operatörü, genesis, L1 profili, token ve canlı L1 satın alma kanıtı tamamlanınca yeniden değerlendir. Hackathon manifestinde mevcut Fuji C-Chain kanıtı kullanılıyor. [L1 planı](docs/plans/07-avalanche-l1.md)

## Teslim ve jüri

- [ ] Final metnini onayla. Takım sayfasındaki tek cümlelik tanım en fazla 160 karakter ve oylama listesinde görünecek. [README](README.md) ile [teslim manifestindeki](hackathon.json) ekip bilgilerini, AI kullanım açıklamasını ve simülasyon olarak belirtilen parçaları demoda gerçekten kullandıklarınla karşılaştır.
- [ ] **5 Aralık saat 16.30’dan önce** özel takım sayfandaki **2. adımı** tamamla. Proje adı, tek cümlelik tanım, açıklama, kabul edilen repo bağlantısı, herkese açık video ve canlı demo adresini gir. Bağlantıları son kez açıp “Projeyi teslim et” düğmesine bas. Teslimde hata fark edersen kapanıştan önce organizatöre yaz.
- [ ] Arkhaus’taki iki dakikalık jüri soru-cevabı için şu yanıtları prova et: İlk kullanıcı kim? Kim hangi işlem için ücret öder? İki satıcı aynı görev için tahsilat isterse Fuji kontratı ne yapar? Hackathondan sonra ilk pilotu kiminle denemek istiyorsun ve önümüzdeki üç ay ne kadar zaman ayırabilirsin?

[Resmî hackathon rehberi](https://hackathon.4visiontalks.com/HACKATHON.md) · [Katılımcı rehberi](docs/PARTICIPANT_GUIDE.md)
