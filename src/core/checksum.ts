/**
 * checksum.ts – generowanie i weryfikacja skrótu SHA-256 (Web Crypto API).
 * Skrót liczony jest z kanonicznego JSON-a (posortowane klucze), więc kolejność
 * pól w pliku nie wpływa na wynik.
 */

/** JSON z posortowanymi kluczami obiektów (rekurencyjnie). */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Skrót dokumentu z pominięciem pola meta.integritySha256. */
export async function computeIntegrity(doc: { meta: Record<string, unknown> } & Record<string, unknown>): Promise<string> {
  const { integritySha256: _ignored, ...metaRest } = doc.meta;
  return sha256Hex(canonicalJson({ ...doc, meta: metaRest }));
}

export async function verifyIntegrity(doc: { meta: Record<string, unknown> } & Record<string, unknown>): Promise<boolean> {
  const expected = doc.meta.integritySha256;
  if (typeof expected !== 'string') return false;
  return (await computeIntegrity(doc)) === expected.toLowerCase();
}
