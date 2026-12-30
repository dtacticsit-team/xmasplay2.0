import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Language, TRANSLATIONS, TranslationBundle } from './translations';

const KEY_LANGUAGE = 'satnp_language';
const KEY_DESKTOP_DISMISSED = 'satnp_desktop_rec_dismissed';

function readStoredLanguage(): Language | null {
  try {
    const val = window.localStorage.getItem(KEY_LANGUAGE);
    if (val === 'en' || val === 'ta') return val;
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

function readDesktopDismissed(): boolean {
  try {
    return window.localStorage.getItem(KEY_DESKTOP_DISMISSED) === '1';
  } catch {
    return false;
  }
}

interface LanguageContextValue {
  lang: Language;
  t: TranslationBundle;
  hasChosenLanguage: boolean;
  desktopRecDismissed: boolean;
  isTamil: boolean;
  setLanguage: (next: Language) => void;
  confirmInitialLanguage: (next: Language) => void;
  dismissDesktopRec: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stored] = useState<Language | null>(() => readStoredLanguage());
  const [lang, setLang] = useState<Language>(stored ?? 'en');
  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(stored !== null);
  const [desktopRecDismissed, setDesktopRecDismissed] = useState<boolean>(() =>
    readDesktopDismissed()
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].meta.pageTitle;
  }, [lang]);

  const setLanguage = useCallback((next: Language) => {
    setLang(next);
    setHasChosenLanguage(true);
    try {
      window.localStorage.setItem(KEY_LANGUAGE, next);
    } catch {
      // Ignore storage write restrictions
    }
  }, []);

  const confirmInitialLanguage = useCallback(
    (next: Language) => {
      setLanguage(next);
    },
    [setLanguage]
  );

  const dismissDesktopRec = useCallback(() => {
    setDesktopRecDismissed(true);
    try {
      window.localStorage.setItem(KEY_DESKTOP_DISMISSED, '1');
    } catch {
      // Ignore storage write restrictions
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      t: TRANSLATIONS[lang],
      hasChosenLanguage,
      desktopRecDismissed,
      isTamil: lang === 'ta',
      setLanguage,
      confirmInitialLanguage,
      dismissDesktopRec,
    }),
    [lang, hasChosenLanguage, desktopRecDismissed, setLanguage, confirmInitialLanguage, dismissDesktopRec]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
