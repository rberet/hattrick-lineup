'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { en, type TranslationDict } from './en';
import { bs } from './bs';
import { de } from './de';
import { fr } from './fr';
import { es } from './es';

export type Locale = 'en' | 'bs' | 'de' | 'fr' | 'es';

export const LOCALES: Record<Locale, { label: string; flagCode: string; flagUrl: string; dict: TranslationDict }> = {
  en: { label: 'English', flagCode: 'gb', flagUrl: 'https://flagcdn.com/w40/gb.png', dict: en },
  bs: { label: 'Bosanski', flagCode: 'ba', flagUrl: 'https://flagcdn.com/w40/ba.png', dict: bs },
  de: { label: 'Deutsch', flagCode: 'de', flagUrl: 'https://flagcdn.com/w40/de.png', dict: de },
  fr: { label: 'Français', flagCode: 'fr', flagUrl: 'https://flagcdn.com/w40/fr.png', dict: fr },
  es: { label: 'Español', flagCode: 'es', flagUrl: 'https://flagcdn.com/w40/es.png', dict: es },
};

const I18nContext = createContext<TranslationDict>(en);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const dict = LOCALES[locale]?.dict ?? en;
  return <I18nContext.Provider value={dict}>{children}</I18nContext.Provider>;
}

export function useI18n(): TranslationDict {
  return useContext(I18nContext);
}
