// Existing orders may contain messages saved by an earlier service version.
const messages = new Map(Object.entries({
  "Geçersiz ürün gereksinimleri": "Invalid product requirements.",
  "Bilinmeyen ürün gereksinimi desteklenmiyor": "This seller does not support one of the product requirements.",
  "Bu satıcı yalnızca eSIM sunar": "This seller only offers eSIMs.",
  "Ürün açıklaması desteklenmiyor": "This seller does not offer the requested product.",
  "Bilinmeyen eSIM koşulu desteklenmiyor": "This seller does not support one of the eSIM requirements.",
  "Ülke, veri ve süre koşulları gereklidir": "Specify a country, data allowance and validity period.",
  "Bu satıcı yalnızca Almanya paketi sunar": "This seller only offers plans for Germany.",
  "İstenen kullanım süresi karşılanamıyor": "The plan does not cover the requested number of days.",
  "İstenen veri miktarı karşılanamıyor": "The plan does not include enough data.",
  "Satıcı bilinmiyor": "Unknown seller.",
  "İstenen teslim süresi karşılanamıyor": "This seller cannot meet the delivery deadline.",
  "Teklif ürün bilgileri doğrulanamadı": "Could not verify the product details.",
  "Satıcı bu isteği karşılayamıyor.": "This seller cannot fulfill the request.",
  "İşlem tamamlanamadı. Aynı görevi tekrar kontrol edin.": "Request failed. Check the same task again.",
  "Önce demo oturumunu açın.": "Open a demo session first.",
  "Önce test kasasını hazırla.": "Prepare the test vault first.",
  "İstek kimliği veya bütçe geçersiz.": "Invalid request ID or budget.",
  "Geçersiz JSON.": "Invalid JSON.",
  "JSON gerekli.": "Send the request as JSON.",
  "İstek çok büyük.": "Request too large.",
  "Farklı kaynak.": "The request must come from this site.",
  "Bir dakika sonra tekrar deneyin.": "Try again in a minute.",
  "Prova daveti geçersiz veya süresi dolmuş.": "This invitation is invalid or has expired.",
  "Satıcı provası hazırlanıyor.": "The seller demo is being prepared.",
  "Görev bulunamadı.": "Task not found.",
  "Bu oturumda ödeme yetkisi yok.": "This session cannot authorize a payment.",
  "Bulunamadı.": "Not found.",
  "İşlem tamamlanamadı.": "Request failed.",
  "Satıcı bulunamadı.": "Seller not found.",
  "Canlı prova hazırlanıyor.": "The live demo is being prepared.",
  "İstek veya bütçe geçersiz.": "Invalid request or budget.",
  "Bu senaryo sunucu oturumuna ayrılmıştır.": "This scenario requires a presenter session.",
  "Kasa fonlama ve harcama onayı bekliyor.": "The vault is waiting for funding and spending approval.",
  "Bu prova oturumunda bir satın alma görevi kullanılabilir.": "This demo session allows one purchase task.",
  "Ağ durumu bekleniyor. Aynı isteği yeniden kontrol edin.": "Waiting for network confirmation. Check the same request again."
}));

export function serviceMessage(message) {
  return messages.get(message) ?? message;
}
