export interface Level {
  low: boolean;
  out: boolean;
  tag: 'out' | 'last one' | null;
}

// Level-bar rule (AC-5.4): low when available is 1 or less, tag "out" at 0, tag "last one" at 1.
export function levelOf(available: number): Level {
  return {
    low: available <= 1,
    out: available === 0,
    tag: available === 0 ? 'out' : available === 1 ? 'last one' : null
  };
}
