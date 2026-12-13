// Authoritative form and stamina factor tables, shared by ratings logic.
// Values follow the official Hattrick wiki:
//   Form    https://wiki.hattrick.org/index.php?title=Form
//   Stamina https://wiki.hattrick.org/index.php?title=Stamina
// Index 0 is a placeholder so array index equals the level.

// Share of maximum capability retained at each form level (1..8).
// (1=disastrous … 8=excellent)
export const FORM_FACTOR_BY_LEVEL = [0, 0.33, 0.46, 0.6, 0.72, 0.82, 0.9, 0.96, 1.0];

// Average 90-minute match performance retained at each stamina level (1..9).
// (1=disastrous … 8=excellent, 9=formidable)
export const STAMINA_FACTOR_BY_LEVEL = [0, 0.65, 0.7, 0.76, 0.82, 0.88, 0.93, 0.97, 0.99, 1.0];

/** Linearly interpolate a 1-indexed factor table for a (possibly fractional) level. */
export function factorFromTable(table: number[], level: number): number {
  const maxLevel = table.length - 1;
  const clamped = Math.min(maxLevel, Math.max(1, level));
  const lower = Math.floor(clamped);
  const upper = Math.min(maxLevel, lower + 1);
  return table[lower] + (table[upper] - table[lower]) * (clamped - lower);
}