# Oldubitti canlı demo çekim sırası

**Ekran sırası** · GitHub sunumu → OlduBitti Video Demo sohbeti → test eSIM teslimatı → aynı siparişin Fuji makbuzu. [GitHub’da göstereceğin sunum](../presentation/demo-video.md)

## Son prova ve çekim durumu

4 Aralık 2026’da kişisel kasayla yapılan son prova komuttan teslim mesajına **yaklaşık 27 saniye** sürdü. OlduBitti Video Demo yeni bir sipariş kullanır. Kayıt öncesi kullanılabilir bakiyenin ve harcama yetkisinde kalan limitin en az **10 test USDC** olduğunu, ön kontrolde `ready: true` döndüğünü doğrula. Çekim süresini yeni sipariş üzerinden ölç. [Son prova ve Fuji makbuzu](README.md#personal-vault-single-command-run--4-december-2026)

## Kayıttan önce

1. **GitHub sekmesini hazırla.** Sunumu sayfanın başında, **Oldubitti** başlığı ve **Canlı demo** bölümü görünecek şekilde açık bırak.
2. **OlduBitti Video Demo bağlantısını doğrula.** Çekim botu isteği doğrudan HTTPS ile Mac’teki tek siparişlik imzalayıcıya iletir. Kişisel Fuji kasasında en az **10 test USDC**, geçerli harcama yetkisi ve imzalayıcıda test AVAX hazır olmalı. Grok’un kendi bilgisayarından yapılan çekim ön kontrolü `ready: true` dönmeli. [Kişisel kasa provası](personal-vault-grok-esim.md)
3. **OlduBitti Video Demo sohbetini hazır bırak.** İlk kullanıcı mesajı olarak aşağıdaki komutu kayıt sırasında gönder. Bağlantı kontrollerini hazırlık sohbetinden yap.
4. **Cap’i kontrol et.** **Studio → Display → Built-in Retina Display** seç. Kamera **FaceTime HD Camera**, mikrofon bağlı **AirPods**, sistem sesi **No System Audio**. AirPods bağlı görünmüyorsa Mac’in dahili mikrofonunu seç. GitHub, Grok Bot ve Explorer geçişi için aynı ekranı kullan. **Teleprompter**’ı açıp metni hazırla. Kayıt penceresindeki mikrofon seviyesini konuşarak kontrol et. [Cap Studio rehberi](https://cap.so/docs/recording/studio-mode)

Tarayıcı akışını kullanacaksan ilgili botun **Bot’s computer** ekranında kullanılmamış yetkili oturumu aç. **Buy with a 10 test USDC limit** düğmesini ve yeterli bakiyeyi kontrol et. [Davetli oturum hazırlığı](hosted.md#rehearsal)

## Kayıt açıkken

| Sıra | Ekranda ne yapacağım? | Ne söyleyeceğim? |
| --- | --- | --- |
| **1 · 00:00–00:15** | Cap’te **Start Recording**’e bas. GitHub’da başlığı ve canlı demo bölümünü göster. | “Uçağa binmeden önce Almanya’da mobil internete ihtiyacım var. Vizyonumuz, kişisel AI agent’larının bir sonraki arayüz olması. Oldubitti ile agent’ıma ne istediğimi ve bütçemi söylüyorum. Uygun tekliflerden en hızlısını satın alıyor.” |
| **2 · Yaklaşık 00:15** | Grok Bot sohbetine geç. Aşağıdaki komutu bir kez gönder. **Gönderdiğin an** sipariş süresinin başlangıcı. | Komutu ekranda birkaç saniye bırak. |
| **3 · Bot çalışırken** | Sohbette kal. Satın alma talimatı ve botun durumu ekranda olsun. | “Kasa önceden test USDC ile fonlandı. Avalanche Fuji harcama tavanını uyguluyor. Satıcı, ödemeyi zincirde doğruladıktan sonra test kodunu veriyor.” |
| **4 · Teslimat göründüğünde** | Yeni siparişin teslim mesajı ilk göründüğünde süreyi durdur. Sohbette satıcı, toplam ve makbuz bağlantısını göster. | “Test eSIM teslim edildi. Bot, bütçe içindeki en hızlı uygun teklifi seçti.” |
| **5 · Hemen ardından** | Aynı siparişin **Fuji transaction ID** veya makbuz bağlantısına tıkla. Explorer’da işlem başarısını, satıcı ve platform transferlerini göster. | “Bu siparişte satıcıya 9,00, platforma 0,50 test USDC gitti.” Bu tutarları yeni makbuzla eşleşiyorsa söyle. |
| **6 · Kapanış** | Makbuz ekrandayken kapanışı söyle, ardından **Stop Recording**’e bas. | “Ödeme Fuji test ağında gerçekleşti. eSIM teslimatı simülasyon. Şimdi gerçek tedarikçilerle pilot arıyoruz.” |

**Grok Bot’a tek mesaj**

> OlduBitti’yi kullanarak Almanya için 7 günlük, en az 5 GB’lık bir eSIM al. Tüm ücretler dahil 10 test USDC’yi geçme. Uygun seçeneklerden en hızlısını seç ve makbuzu göster.

**Bir şey takılırsa** · Görev başladıysa aynı görevin durumunda kal. Bot eski bir makbuz açarsa işlem saatini kontrol et ve çekimi durdur. Bir sonraki denemeyi kullanılmamış yetkili oturumla başlat. Önceki bir provanın ekranını kullanırsan tarihini ve **prova kaydı** olduğunu belirt.

## Kaydı bitirdikten sonra

Cap Studio editöründe **Camera** yerleşimini **sağ alt** seç. Kamera kutusu makbuzu veya sohbeti kapatıyorsa biraz küçült. **Export → MP4 → File** ile Mac’e kaydet. Videoyu baştan sona oynat. Gönderme anıyla yeni siparişin teslim mesajı arasındaki süreyi videodan da ölçebilirsin. Aynı siparişin makbuzunu, sesini ve kamera kutusunu doğrula. Yayın kopyasında özel davetler ve teslim kodu görünmesin. **Teslim videosu en fazla 2 dakika 30 saniye.** [Cap Studio rehberi](https://cap.so/docs/recording/studio-mode) · [Hackathon video kuralları](https://avax-defi-hackathon.vercel.app/HACKATHON.md)
