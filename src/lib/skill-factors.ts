// Authoritative form and stamina factor tables, shared by ratings and
// training logic. Values follow the official Hattrick wiki:
//   Form    https://wiki.hattrick.org/index.php?title=Form
//   Stamina https://wiki.hattrick.org/index.php?title=Stamina
// Index 0 is a placeholder so array index equals the level (1..8).

// Share of maximum capability retained at each form level (1..8).
// (disastrous=1 … excellent=8)
export const FORM_FACTOR_BY_LEVEL = [0, 0.33, 0.46, 0.6, 0.72, 0.82, 0.9, 0.96, 1.0];

// Share of performance retained at each stamina level (1..8).
export const STAMINA_FACTOR_BY_LEVEL = [0, 0.35, 0.44, 0.53, 0.63, 0.72, 0.81, 0.91, 1.0];

/** Linearly interpolate a level-1..8 factor table for a (possibly fractional) level. */
export function factorFromTable(table: number[], level: number): number {
  const clamped = Math.min(8, Math.max(1, level));
  const lower = Math.floor(clamped);
  const upper = Math.min(8, lower + 1);
  return table[lower] + (table[upper] - table[lower]) * (clamped - lower);
}