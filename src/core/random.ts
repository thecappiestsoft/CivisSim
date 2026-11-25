/**
 * Deterministyczne „losowanie” – ta sama sesja zawsze daje ten sam wynik,
 * dzięki czemu wyniki na tablicy są powtarzalne i możliwe do sprawdzenia.
 */

/** 32-bitowy hash FNV-1a. */
export function fnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Wartość losowa 0..1 wyznaczana z ziarna i klucza. */
export function seededUnit(seed: string, key: string): number {
  return fnv1a(`${seed}::${key}`) / 0xffffffff;
}

/** Generator id (nie musi być kryptograficzny). */
export function makeId(prefix: string): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rnd}`;
}
