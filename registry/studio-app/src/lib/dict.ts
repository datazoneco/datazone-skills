/**
 * All UI copy: one entry per key, Turkish and English side by side so neither is forgotten.
 * Keys are `area.name`. This file is the shell and the shared components; the app's own copy goes in
 * `dict-app.ts`. `__tests__/dict.test.ts` asserts that every entry has both languages.
 */
import { appDict } from "./dict-app"

export const dict: Record<string, { tr: string; en: string }> = {
  // --- header
  "header.language": { tr: "Dil", en: "Language" },
  "header.theme": { tr: "Tema", en: "Theme" },
  "header.signed_in": { tr: "{email} olarak oturum açıldı", en: "Signed in as {email}" },
  "header.preview": { tr: "Geliştirme önizlemesi", en: "Development preview" },
  "header.preview_title": { tr: "Önizleme", en: "Preview" },
  "header.mock": { tr: "Örnek verilerle çalışıyor; hiçbir şey kaydedilmez.", en: "Running on sample data; nothing is saved." },
  "theme.light": { tr: "Açık", en: "Light" },
  "theme.dark": { tr: "Koyu", en: "Dark" },
  "theme.system": { tr: "Sistem", en: "System" },

  // --- actions (buttons are verbs)
  "action.save": { tr: "Kaydet", en: "Save" },
  "action.save_n": { tr: "Kaydet ({n})", en: "Save ({n})" },
  "action.saving": { tr: "Kaydediliyor…", en: "Saving…" },
  "action.discard": { tr: "Vazgeç", en: "Discard" },
  "action.cancel": { tr: "Vazgeç", en: "Cancel" },
  "action.delete": { tr: "Sil", en: "Delete" },
  "action.retry": { tr: "Tekrar dene", en: "Try again" },
  "action.reload_page": { tr: "Sayfayı yenile", en: "Reload page" },
  "action.open": { tr: "Aç", en: "Open" },
  "action.close": { tr: "Kapat", en: "Close" },
  "action.export_excel": { tr: "Excel'e aktar", en: "Export to Excel" },
  "action.clear_filters": { tr: "Filtreleri temizle", en: "Clear filters" },
  "action.clear_filters_n": { tr: "Filtreleri temizle ({n})", en: "Clear filters ({n})" },
  "action.clear_search": { tr: "Aramayı temizle", en: "Clear search" },
  "action.show_more": { tr: "Daha fazla göster ({n})", en: "Show more ({n})" },

  // --- shared components
  "common.info": { tr: "Açıklama", en: "What is this?" },
  "common.help": { tr: "Bu ekranın kılavuzu", en: "This screen's guide" },
  "common.unsaved": { tr: "{n} kaydedilmemiş değişiklik", en: "{n} unsaved change||{n} unsaved changes" },
  "common.saved": { tr: "Kaydedildi", en: "Saved" },
  "common.save_failed": { tr: "Kaydedilemedi: {message}", en: "Could not save: {message}" },
  "common.not_found": { tr: "Sayfa bulunamadı", en: "Page not found" },
  "list.count": { tr: "{n} kayıt", en: "{n} record||{n} records" },
  "list.range": { tr: "{from}–{to} / {total}", en: "{from}–{to} of {total}" },
  "list.empty": { tr: "Kayıt yok", en: "Nothing here yet" },
  "list.empty_filtered": { tr: "Bu filtrelerle eşleşen kayıt yok", en: "No records match these filters" },
  "list.search": { tr: "Ara…", en: "Search…" },
  "list.all": { tr: "Tümü", en: "All" },
  "list.sort": { tr: "{column} sütununa göre sırala", en: "Sort by {column}" },
  "bulk.selected": { tr: "{n} seçili", en: "{n} selected" },
  "bulk.clear": { tr: "Seçimi kaldır", en: "Clear selection" },
  "pager.prev": { tr: "Önceki", en: "Previous" },
  "pager.next": { tr: "Sonraki", en: "Next" },
  "pager.of": { tr: "Sayfa {page} / {pages}", en: "Page {page} of {pages}" },

  // --- severity and status tones
  "sev.critical": { tr: "Kritik", en: "Critical" },
  "sev.high": { tr: "Yüksek", en: "High" },
  "sev.medium": { tr: "Orta", en: "Medium" },
  "sev.low": { tr: "Düşük", en: "Low" },
  "status.unknown": { tr: "Bilinmiyor", en: "Unknown" },

  // --- errors and session
  "error.title": { tr: "Bir sorun oluştu", en: "Something went wrong" },
  "error.session": { tr: "Oturumunuz sona erdi. Devam etmek için sayfayı yenileyin.", en: "Your session has ended. Reload the page to continue." },
  "error.forbidden": { tr: "Bu işlem için yetkiniz yok. {message}", en: "You do not have permission for this. {message}" },
  "session.expired": { tr: "Oturumunuz sona erdi.", en: "Your session has ended." },
  "session.expired_hint": { tr: "Kaydedilmemiş değişiklikler kaybolabilir.", en: "Unsaved changes may be lost." },

  // --- context strip
  "strip.label": { tr: "Bağlam", en: "Context" },
  "strip.computed": { tr: "Hesaplandı", en: "Computed" },
  "strip.refresh": { tr: "Yeniden hesapla", en: "Recompute" },
  "strip.refresh_now": { tr: "Şimdi yeniden hesapla", en: "Recompute now" },
  "strip.refreshing": { tr: "Yeniden hesaplanıyor, {s} sn", en: "Recomputing, {s} s" },
  "strip.stale": { tr: "Veri sonuçlardan yeni", en: "The data is newer than the results" },
  "strip.pending": { tr: "{n} kayıt henüz sonuçlara yansımadı", en: "{n} save is not in the results yet||{n} saves are not in the results yet" },

  // --- command palette
  "palette.open": { tr: "Ara veya komut çalıştır", en: "Search or run a command" },
  "palette.short": { tr: "Ara", en: "Search" },
  "palette.placeholder": { tr: "Sayfa, kayıt veya komut ara…", en: "Search pages, records or commands…" },
  "palette.empty": { tr: "Sonuç yok.", en: "No results." },
  "palette.pages": { tr: "Sayfalar", en: "Pages" },
  "palette.search": { tr: "Arama", en: "Search" },
  "palette.ask": { tr: "Orion'a sor: “{q}”", en: "Ask Orion: “{q}”" },
  "palette.actions": { tr: "İşlemler", en: "Actions" },

  // --- Orion
  "orion.name": { tr: "Orion", en: "Orion" },
  "orion.sub": { tr: "Verileri okur ve açıklar; hiçbir veriyi değiştirmez.", en: "Reads and explains the data; never changes it." },
  "orion.open": { tr: "Orion'u aç", en: "Open Orion" },
  "orion.ask": { tr: "Orion'a sor", en: "Ask Orion" },
  "orion.explain": { tr: "Orion ile açıkla", en: "Explain with Orion" },
  "orion.new": { tr: "Yeni sohbet", en: "New chat" },
  "orion.suggested": { tr: "Örnek sorular", en: "Suggested questions" },
  "orion.placeholder": { tr: "Bir soru yazın…", en: "Ask a question…" },
  "orion.unavailable": { tr: "Orion şu anda kullanılamıyor", en: "Orion is not available right now" },
  "orion.loading": { tr: "Orion hazırlanıyor…", en: "Getting Orion ready…" },
  "orion.thinking": { tr: "Orion verileri okuyor…", en: "Orion is reading the data…" },
  "orion.queries": { tr: "{n} sorgu", en: "{n} query||{n} queries" },
  "orion.failed": { tr: "Yanıt alınamadı. Tekrar deneyin.", en: "No answer came back. Try again." },
  "orion.stopped": { tr: "Durduruldu.", en: "Stopped." },
  "orion.missing": { tr: "Bu projede Orion henüz kurulmamış.", en: "Orion is not set up in this project yet." },
  "orion.missing_hint": { tr: "Proje yöneticinizden Orion'u etkinleştirmesini isteyin.", en: "Ask your project admin to enable Orion." },
  "orion.unreachable": { tr: "Orion'a ulaşılamadı.", en: "Orion could not be reached." },
  "orion.context": { tr: "Bağlam:", en: "Context:" },
  "orion.clear_context": { tr: "Bağlamı kaldır", en: "Remove context" },
  "orion.send": { tr: "Gönder", en: "Send" },
  "orion.stop": { tr: "Durdur", en: "Stop" },
  "orion.disclaimer": { tr: "Orion yanılabilir; önemli rakamları kaynağından doğrulayın.", en: "Orion can be wrong; check important figures against the source." },
  "orion.generated": { tr: "Orion üretti · {when} · veriyi değiştirmez", en: "Written by Orion · {when} · does not change data" },
  "orion.regenerate": { tr: "Yeniden üret", en: "Regenerate" },
  "orion.stale": { tr: "Bu açıklama üretildikten sonra veriler değişti.", en: "The data changed after this explanation was written." },

  ...appDict,
}
