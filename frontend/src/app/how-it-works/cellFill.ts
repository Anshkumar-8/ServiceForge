// CAP-40UF stock run shown in the "life of a reservation" picture: 10 -> 9 -> 9 -> 10.
export const BARS = [{ x: 30, avail: 10 }, { x: 290, avail: 9 }, { x: 550, avail: 9 }, { x: 810, avail: 10 }] as const;
export const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type CellKind = 'free' | 'held-light' | 'held-dark';

export const FILL_COLOR: Record<CellKind, string> = {
  'free': '#1f9d73',
  'held-light': '#8fb8e8',
  'held-dark': '#1b5fa8'
};

// Ported from how-it-works.component.ts cellFill: free cells are green; a held cell is light blue
// in the second bar (after Reserve) and dark blue otherwise.
export function cellFill(bar: number, cell: number): CellKind {
  const free = cell < BARS[bar].avail;
  if (free) { return 'free'; }
  return bar === 1 ? 'held-light' : 'held-dark';
}
