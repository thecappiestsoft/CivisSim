import type { CSSProperties } from 'react';

/** Styl ustawiający zmienną CSS --party (kolor klubu/komitetu) dla elementu. */
export const partyStyle = (color: string | undefined): CSSProperties =>
  ({ '--party': color ?? 'var(--primary)' }) as CSSProperties;
