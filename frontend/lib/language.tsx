"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "hi" | "gu";

const messages = {
  en: {
    home: "Home", alerts: "Alerts", shelters: "Shelters", report: "Report",
    reportIncident: "Report an incident", findShelter: "Find a shelter", readAlerts: "Read alerts",
    offlineSafetyGuide: "Offline safety guide", openSafetyMap: "Open safety map", call112: "Call 112",
    saveData: "Save data", dataSaverOn: "Data saver on", mapPaused: "Map tiles are paused to save data.",
    loadMapOnce: "Load map once", mapLoadsOnScroll: "Map loads when you reach this section.",
    language: "Language",
    citizenTitle: "Know what is happening near you. Reach safety faster.",
    citizenIntro: "Alerts, open shelters and citizen reports from your area, in one place.",
    guideDescription: "Basic steps while you seek current instructions from local emergency authorities.",
    immediateDanger: "If you are in immediate danger",
    prepareToLeave: "Prepare to leave, if it is safe",
  },
  hi: {
    home: "होम", alerts: "चेतावनियाँ", shelters: "आश्रय स्थल", report: "रिपोर्ट",
    reportIncident: "घटना की रिपोर्ट करें", findShelter: "आश्रय स्थल खोजें", readAlerts: "चेतावनियाँ पढ़ें",
    offlineSafetyGuide: "ऑफ़लाइन सुरक्षा मार्गदर्शिका", openSafetyMap: "सुरक्षा मानचित्र खोलें", call112: "112 पर कॉल करें",
    saveData: "डेटा बचाएँ", dataSaverOn: "डेटा बचत चालू", mapPaused: "डेटा बचाने के लिए मानचित्र रुका हुआ है।",
    loadMapOnce: "मानचित्र एक बार खोलें", mapLoadsOnScroll: "इस भाग तक पहुँचने पर मानचित्र खुलेगा।",
    language: "भाषा",
    citizenTitle: "अपने आस-पास की जानकारी पाएँ। सुरक्षित स्थान तक जल्दी पहुँचें।",
    citizenIntro: "आपके क्षेत्र की चेतावनियाँ, खुले आश्रय स्थल और नागरिक रिपोर्ट एक ही जगह।",
    guideDescription: "स्थानीय आपातकालीन अधिकारियों के निर्देश मिलने तक अपनाए जाने वाले बुनियादी कदम।",
    immediateDanger: "यदि आप तुरंत खतरे में हैं",
    prepareToLeave: "सुरक्षित हो तो निकलने की तैयारी करें",
  },
  gu: {
    home: "હોમ", alerts: "ચેતવણીઓ", shelters: "આશ્રયસ્થાનો", report: "રિપોર્ટ",
    reportIncident: "ઘટનાની જાણ કરો", findShelter: "આશ્રયસ્થાન શોધો", readAlerts: "ચેતવણીઓ વાંચો",
    offlineSafetyGuide: "ઑફલાઇન સુરક્ષા માર્ગદર્શિકા", openSafetyMap: "સુરક્ષા નકશો ખોલો", call112: "112 પર કૉલ કરો",
    saveData: "ડેટા બચાવો", dataSaverOn: "ડેટા બચત ચાલુ", mapPaused: "ડેટા બચાવવા નકશાની ટાઇલ્સ રોકેલી છે.",
    loadMapOnce: "નકશો એક વાર ખોલો", mapLoadsOnScroll: "આ વિભાગ સુધી પહોંચો ત્યારે નકશો ખુલશે.",
    language: "ભાષા",
    citizenTitle: "તમારી આસપાસ શું થઈ રહ્યું છે તે જાણો. ઝડપથી સુરક્ષિત સ્થળે પહોંચો.",
    citizenIntro: "તમારા વિસ્તારની ચેતવણીઓ, ખુલ્લાં આશ્રયસ્થાનો અને નાગરિક અહેવાલો એક જ જગ્યાએ.",
    guideDescription: "સ્થાનિક કટોકટી અધિકારીઓની હાલની સૂચનાઓ મેળવતાં પહેલાંનાં મૂળભૂત પગલાં.",
    immediateDanger: "જો તમે તાત્કાલિક જોખમમાં હો",
    prepareToLeave: "સુરક્ષિત હોય તો નીકળવાની તૈયારી કરો",
  },
} as const;

type MessageKey = keyof typeof messages.en;

const LANGUAGE_KEY = "suraksha-language";
const LanguageContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void; t: (key: MessageKey) => string } | null>(null);

function readSavedLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    if (saved === "en" || saved === "hi" || saved === "gu") return saved;
  } catch {
    // Keep English as the default when browser storage is unavailable.
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    setLocaleState(readSavedLocale());
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "hi" ? "hi" : locale === "gu" ? "gu" : "en";
  }, [locale]);

  const value = useMemo(() => ({
    locale,
    setLocale(nextLocale: Locale) {
      try { window.localStorage.setItem(LANGUAGE_KEY, nextLocale); } catch {
        // The current page still switches language if browser storage is blocked.
      }
      setLocaleState(nextLocale);
    },
    t(key: MessageKey) { return messages[locale][key]; },
  }), [locale]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}

export function LanguagePicker({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useLanguage();
  return <label className={`inline-flex items-center gap-2 text-sm font-semibold ${className}`}>
    <span className="sr-only">{t("language")}</span>
    <select aria-label={t("language")} value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className="rounded-lg border border-current/30 bg-white/10 px-2.5 py-2 text-inherit outline-offset-2">
      <option value="en" className="text-slate-900">English</option>
      <option value="hi" className="text-slate-900">हिन्दी</option>
      <option value="gu" className="text-slate-900">ગુજરાતી</option>
    </select>
  </label>;
}
