import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { ru } from './ru';
import type { Locale, Translations } from './types';

// Ready to register uz / en translation modules without touching UI components
const dictionaries: Partial<Record<Locale, Translations>> = {
  ru,
};

interface I18nContextValue {
  locale: Locale;
  availableLocales: Locale[];
  setLocale: (next: Locale) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('ru');

  const value = useMemo<I18nContextValue>(() => {
    const t = dictionaries[locale] ?? ru;
    return {
      locale,
      availableLocales: ['ru'],
      setLocale: (next) => {
        if (dictionaries[next]) {
          setLocaleState(next);
        }
      },
      t,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
