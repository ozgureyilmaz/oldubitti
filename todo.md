# Oldubitti · Katılımcı yapılacaklar listesi

**Son teslim 5 Aralık 2026 Cumartesi, saat 16.30 (İstanbul).** Saat, takım sayfasındaki proje teslimi için geçerli.

## Ön hazırlık

- [ ] Özel takım sayfanda **1. adım** kaydedilmediyse yerel ön hazırlık taslağındaki yanıtları gir ve “Formu kaydet” düğmesine bas. Track olarak **Payments & Stablecoin Finance** seç. 5. alana Avalanche ve Fuji’de ilk geliştirme deneyimin olduğunu yaz, 7. alanı boş bırak. Kickoff’ta cuma sabahı mentor eşleşmesi için bu yanıtların kullanılacağı belirtildi.
- [ ] Repo biçimini organizatörle netleştir. Bu repo bağımsız olarak açıldı. Kickoff mesajında şablona uyumun yeterli olduğu, yazılı rehberde ise fork gerektiği belirtiliyor. Sorulacak soru: “Oldubitti resmî şablonun dosyalarını ve README yapısını kullanıyor. Bu repo linkini olduğu gibi teslim edebilir miyim?”

## Pazar ihtiyacı ve sunum

- [ ] Agentic commerce talebindeki değişimi gösteren tweetleri ve veri kaynaklarını paylaş. Sunumun “Neden şimdi?” bölümünde kullanacağımız her sayı için ilk kaynağı, ölçülen davranışı (ajan yönlendirmesi, tamamlanan sipariş veya harcama) ve karşılaştırılan dönemleri doğrulayalım. Oldubitti’nin çok satıcılı satın alma akışına doğrudan ihtiyaç gösteren kullanıcı örneklerini de [pilot bulgularıyla](docs/plans/06-scoring-pilot-and-submission.md) birlikte değerlendirelim.

## Fuji cüzdanı ve faucet · şimdi yapılabilir

- [ ] **Demo cüzdanını hazırla.** Core’da yalnız bu proje için yeni bir test cüzdanı oluştur. Testnet modunda **Avalanche Fuji C-Chain** seç; zincir kimliği `43113`, RPC `https://api.avax-test.network/ext/bc/C/rpc`. Alıcı/sahip cüzdanının açık `0x…` adresini kopyala. Kurtarma kelimeleri ve imza anahtarları cüzdanda veya yerel gizli ayarlarda kalır. [Ağ ayarları](https://build.avax.network/academy/blockchain/x402-payment-infrastructure/04-x402-on-avalanche/02-network-setup)
- [ ] **Gas için test AVAX al.** Builder Hub’a giriş yap (ilk kez kullanıyorsan hesap aç), Core cüzdanını bağla ve C-Chain bakiyene faucet’ten test AVAX geldiğini doğrula. Deploy, kullanıcı yetkilendirmesi ve `reserveTask` / `settleTask` işlemlerini gönderen adreslerde gas bulunmalı. Teknik kurulumda ayrı bir işlem gönderici adresi verilirse o Fuji adresine de test AVAX ayır. [Builder Hub faucet](https://build.avax.network/console/primary-network/faucet) · [Avalanche kılavuzu](https://build.avax.network/academy/avalanche-l1/avalanche-fundamentals/04-creating-an-l1/02a-claim-testnet-tokens)
- [ ] **Satın alma bütçesi için test USDC al.** Circle’ın herkese açık faucet’inde `USDC → Avalanche Fuji` seç, alıcı cüzdanının adresini gir ve bakiyeyi kontrol et. Circle hesabı gerekmiyor. Yayımlanan limit adres ve ağ başına iki saatte 20 test USDC. İlk 20, tek demo kasasının başlangıç bütçesi; ücretli prova tekrarları için bakiyeyi önceden tamamla. Fuji test USDC kontratı `0x5425890298aed601595a70AB815c96711a31Bc65`. [Circle faucet](https://faucet.circle.com/) · [Fuji token kaydı](https://docs.0xgasless.com/x402/supported-chains/)

## Kontrat çıktıktan sonra · sahne öncesi

- [ ] **x402 fonlama ve harcama yetkisi.** Seçilen 0xGasless facilitator için hesap veya API anahtarı açma adımı yok. Deploy sonrası uygulamada ağın Fuji, alıcının kendi Oldubitti kasan ve tutarın 20 test USDC olduğunu kontrol et; x402 `exact` fonlama yetkisini test cüzdanında imzala. Kasa bakiyesi ve işlem makbuzu görününce iki demo satıcısı için görev başı 10, toplam en fazla 20 test USDC ve provayı kapsayan kısa bir süreyle ajan yetkisini onayla. [Facilitator API](https://docs.0xgasless.com/x402/facilitator-api/)

## Kişisel ajan ve demo

- [ ] Kendi Dot oturumunda Oldubitti sayfasını aç. [Demo bağlamını](docs/plans/05-dot-setup-and-live-demo.md#presenter-preflight) önceden yükle, sunulan site izinlerini incele ve salt okunur teklif çağrısını dene. Dot tek komutluk test alımını tamamlayamıyorsa aynı akışı Grokbot hesabında desteklenen bir bağlantıyla prova et.
- [ ] Bir prova yap. Dot’tan “Almanya için yedi günlük, en az 5 GB internet al. Tüm ücretler dahil 10 test USDC’yi geçme” diye iste. Mesajdan sonra yeni talimat, cüzdan imzası veya tıklama gerekip gerekmediğini kaydet. İlk satıcı kesin reddettiğinde diğerine geçişi, tek Fuji tahsilatını ve test kodunu gör. Tek komutlu canlı akış için provayı bu ölçütlerle geçen ajanı kullan.
- [ ] **En fazla 2 dakika 30 saniyelik** demo videosunu kaydet. Kullanıcı isteğini, seçilen teklifi, satıcı ve platform paylarını ve Fuji’deki işlemi göster. eSIM mağazalarının ve kurulum kodunun simülasyon olduğunu söyle. Videoyu yayımla ve bağlantıyı oturum açmadan izleyebildiğini kontrol et.

## Teslim ve jüri

- [ ] Final metnini onayla. Takım sayfasındaki tek cümlelik tanım en fazla 160 karakter ve oylama listesinde görünecek. [README](README.md) ile [teslim manifestindeki](hackathon.json) ekip bilgilerini, AI kullanım açıklamasını ve simülasyon olarak belirtilen parçaları demoda gerçekten kullandıklarınla karşılaştır.
- [ ] **5 Aralık saat 16.30’dan önce** özel takım sayfandaki **2. adımı** tamamla. Proje adı, tek cümlelik tanım, açıklama, kabul edilen repo bağlantısı, herkese açık video ve canlı demo adresini gir. Bağlantıları son kez açıp “Projeyi teslim et” düğmesine bas. Teslimde hata fark edersen kapanıştan önce organizatöre yaz.
- [ ] Arkhaus’taki iki dakikalık jüri soru-cevabı için şu yanıtları prova et: İlk kullanıcı kim? Kim hangi işlem için ücret öder? İki satıcı aynı görev için tahsilat isterse Fuji kontratı ne yapar? Hackathondan sonra ilk pilotu kiminle denemek istiyorsun ve önümüzdeki üç ay ne kadar zaman ayırabilirsin?

[Resmî hackathon rehberi](https://hackathon.4visiontalks.com/HACKATHON.md) · [Katılımcı rehberi](docs/PARTICIPANT_GUIDE.md)
