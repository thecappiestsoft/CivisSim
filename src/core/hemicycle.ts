/**
 * hemicycle.ts – geometria sali sejmowej.
 * Rozmieszcza N punktów na koncentrycznych łukach (współrzędne biegunowe r, θ),
 * a następnie przypisuje je do klubów od lewej do prawej strony sceny politycznej.
 */

export interface SeatPoint {
  x: number;
  y: number;
  r: number;
  theta: number;
  row: number;
}

export interface HemicycleLayout {
  points: SeatPoint[];
  dotRadius: number;
  width: number;
  height: number;
}

/** Układ w viewBox 0 0 200 108 (środek łuku w (100, 102), promień zewnętrzny 96). */
export function layoutHemicycle(totalSeats: number): HemicycleLayout {
  const width = 200;
  const height = 108;
  const cx = 100;
  const cy = 102;
  const outer = 96;
  if (totalSeats <= 0) return { points: [], dotRadius: 0, width, height };

  const rows = Math.max(1, Math.min(14, Math.round(Math.sqrt(totalSeats / 2.6))));
  const inner = rows === 1 ? outer : outer * 0.38;
  const radii = Array.from({ length: rows }, (_, i) => (rows === 1 ? outer : inner + ((outer - inner) * i) / (rows - 1)));
  const sumR = radii.reduce((s, r) => s + r, 0);

  // Liczba miejsc w rzędzie proporcjonalna do długości łuku (największe reszty).
  const raw = radii.map((r) => (totalSeats * r) / sumR);
  const counts = raw.map(Math.floor);
  let left = totalSeats - counts.reduce((s, n) => s + n, 0);
  raw
    .map((v, i) => ({ i, rem: v - Math.floor(v) }))
    .sort((a, b) => b.rem - a.rem || b.i - a.i)
    .forEach(({ i }) => {
      if (left > 0) { counts[i] += 1; left -= 1; }
    });

  const points: SeatPoint[] = [];
  radii.forEach((r, row) => {
    const n = counts[row];
    for (let j = 0; j < n; j++) {
      const theta = n === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (n - 1);
      points.push({ x: cx + r * Math.cos(theta), y: cy - r * Math.sin(theta), r, theta, row });
    }
  });

  // Kolejność: od lewej (θ = π) do prawej (θ = 0); przy tym samym kącie – od środka.
  points.sort((a, b) => b.theta - a.theta || a.r - b.r);

  const rowGap = rows === 1 ? outer : (outer - inner) / (rows - 1);
  const arcGap = (Math.PI * outer) / Math.max(1, counts[counts.length - 1] - 1);
  const dotRadius = Math.max(0.6, Math.min(rowGap, arcGap, 9) * 0.4);
  return { points, dotRadius, width, height };
}

export interface SeatOwner {
  id: string;
  seats: number;
  spectrum: number;
}

/** Zwraca listę id właścicieli miejsc w kolejności punktów (null = miejsce nieobsadzone). */
export function assignSeats(owners: SeatOwner[], totalSeats: number): (string | null)[] {
  const ordered = [...owners].filter((o) => o.seats > 0).sort((a, b) => a.spectrum - b.spectrum);
  const out: (string | null)[] = [];
  for (const o of ordered) for (let i = 0; i < o.seats && out.length < totalSeats; i++) out.push(o.id);
  while (out.length < totalSeats) out.push(null);
  return out;
}
