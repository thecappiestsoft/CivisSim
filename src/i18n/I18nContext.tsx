/**
 * Kontekst i18n: aktualny język, funkcja t() i formatery liczb.
 * Użycie w komponencie:  const { t, fmt } = useI18n();  t('electoral.seatOf', { n: 3, m: 8 })
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import en from './locales/en';
import pl from './locales/pl';
import type { Dict, Lang, TParams } from './types';

const DICTS: Record<Lang, Dict> = { pl: pl as unknown as Dict, en: en as unknown as Dict };
const STORAGE_KEY = 'civis-sim:lang';

function lookup(dict: Dict, path: string): string | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of path.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

function interpolate(text: string, params?: TParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, key: string) => (key in params ? String(params[key]) : m));
}

export interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, params?: TParams) => string;
  fmt: {
    int: (n: number) => string;
    dec: (n: number, digits?: number) => string;
    pct: (fraction: number, digits?: number) => string;
    dateTime: (iso: string) => string;
  };
}

const I18nCtx = createContext<I18n | null>(null);

export function detectInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pl' || saved === 'en') return saved;
  } catch {
    /* brak localStorage */
  }
  return navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

export function I18nProvider({ children, initialLang }: { children: ReactNode; initialLang: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignoruj */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `CivisSim — ${lookup(DICTS[lang], 'app.tagline')}`;
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
    const intF = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    return {
      lang,
      setLang,
      t: (key, params) => interpolate(lookup(DICTS[lang], key) ?? lookup(DICTS.pl, key) ?? key, params),
      fmt: {
        int: (n) => intF.format(n),
        dec: (n, digits = 2) =>
          new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
        pct: (f, digits = 2) =>
          new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(f),
        dateTime: (iso) => new Date(iso).toLocaleString(locale),
      },
    };
  }, [lang, setLang]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error('useI18n musi być użyty wewnątrz <I18nProvider>');
  return ctx;
}
