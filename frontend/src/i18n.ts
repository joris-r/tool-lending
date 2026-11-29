import i18next, { type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import type { Language } from "./language";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

export function createI18n(language: Language): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    resources: { fr: { translation: fr }, en: { translation: en } },
    lng: language,
    fallbackLng: "fr",
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
