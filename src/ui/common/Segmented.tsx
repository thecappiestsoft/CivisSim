import type { ReactNode } from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Etykieta dla czytników ekranu (wymagana, gdy label to sama ikona). */
  ariaLabel?: string;
  title?: string;
}

interface SegmentedProps<T extends string> {
  value: T;
  options: SegmentOption<T>[];
  onChange: (v: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** Przełącznik segmentowy (np. PL | EN, jasno | ciemno, wybór metody). */
export function Segmented<T extends string>({ value, options, onChange, ariaLabel, size = 'md', className = '' }: SegmentedProps<T>) {
  return (
    <div className={`segmented segmented--${size} ${className}`} role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          aria-label={o.ariaLabel}
          title={o.title ?? o.ariaLabel}
          className={`segmented__option ${o.value === value ? 'is-active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
