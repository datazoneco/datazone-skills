/** The app's own copy, spread into dict.ts. Turkish and English side by side; keys are `area.name`. */
export const appDict: Record<string, { tr: string; en: string }> = {
  "app.title": { tr: "Uygulama adı", en: "App name" },
  "app.subtitle": { tr: "Uygulamanın ne yaptığını ve ne yapmadığını anlatan tek cümle.", en: "One sentence on what the app does, and what it does not." },
  "tab.overview": { tr: "Özet", en: "Overview" },

  // the four questions offered in an empty Orion panel: concrete, answerable from this app's data
  "orion.s1": { tr: "Bu dönemde en çok dikkat gerektiren üç konu nedir?", en: "What are the three things that need most attention this period?" },
  "orion.s2": { tr: "Geçen döneme göre ne değişti?", en: "What changed since last period?" },
  "orion.s3": { tr: "En büyük sapma nereden geliyor?", en: "Where does the largest variance come from?" },
  "orion.s4": { tr: "Bu ekrandaki rakamlar nasıl hesaplanıyor?", en: "How are the numbers on this screen calculated?" },

  // labels of WORK_STATUS in lib/status.ts
  "status.new": { tr: "Yeni", en: "New" },
  "status.in_review": { tr: "İncelemede", en: "In review" },
  "status.fixed": { tr: "Düzeltildi", en: "Fixed" },
  "status.verified": { tr: "Doğrulandı", en: "Verified" },
  "status.exception": { tr: "Geçerli istisna", en: "Valid exception" },

  // the example overview; delete with it
  "ov.subtitle": { tr: "Kapsam ve dönem burada yazar", en: "The scope and the period go here" },
  "ov.empty": { tr: "Henüz sayfa yok", en: "No pages yet" },
  "ov.empty_sub": { tr: "Bu ekranı uygulamanın özetiyle değiştirin.", en: "Replace this screen with the app's overview." },
}
