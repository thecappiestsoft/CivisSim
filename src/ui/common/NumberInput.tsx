import { useEffect, useState, type InputHTMLAttributes } from 'react';

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  /** Liczba miejsc po przecinku (0 = liczby całkowite). */
  decimals?: number;
}

/**
 * Pole liczbowe przyjazne dla tablicy: pozwala chwilowo zostawić puste pole
 * i akceptuje przecinek dziesiętny (polska klawiatura).
 */
export function NumberInput({ value, onChange, min, max, decimals = 0, className = '', ...rest }: NumberInputProps) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    const parsed = Number(text.replace(',', '.'));
    if (parsed !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const commit = (raw: string) => {
    setText(raw);
    const n = Number(raw.replace(',', '.').replace(/\s/g, ''));
    if (raw.trim() === '' || !Number.isFinite(n)) return;
    let v = decimals === 0 ? Math.trunc(n) : Number(n.toFixed(decimals));
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    onChange(v);
  };

  return (
    <input
      {...rest}
      className={`input input--number ${className}`}
      inputMode={decimals === 0 ? 'numeric' : 'decimal'}
      value={text}
      onChange={(e) => commit(e.target.value)}
      onBlur={() => setText(String(value))}
    />
  );
}
