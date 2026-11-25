export type Lang = 'pl' | 'en';

export const LANGS: Lang[] = ['pl', 'en'];

/** Drzewo tłumaczeń: zagnieżdżone obiekty zakończone tekstami. */
export interface Dict {
  [key: string]: string | Dict;
}

/** Parametry podstawiane w tekście w miejsce {nazwa}. */
export type TParams = Record<string, string | number>;
