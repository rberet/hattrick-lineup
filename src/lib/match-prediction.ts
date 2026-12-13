import { TeamRatings, MatchPrediction } from '@/types/hattrick';

// Match prediction constants aligned with official Hattrick engine mechanics:
// - Home advantage (~+19.89%, default 1.2) applies ONLY to midfield.
// - Field chances split 35% center / 25% left / 25% right (normalized: 35/85, 25/85, 25/85).
// - Sector conversion follows the empirical Hattrick Codex curve:
//   P(goal) = 0.92 * (att^3.5 / (att^3.5 + def^3.5)).
export const BASE_GOAL_RATE = 2.6;
export const SECTOR_EPSILON = 0.1;
export const DEFAULT_HOME_ADVANTAGE = 1.2;
export const MAX_GOALS = 10;
export const CONVERSION_EXPONENT = 3.5;
export const CONVERSION_SCALE = 0.92;
export const REGULAR_CHANCES_PER_MATCH = 10;
export const SECTOR_WEIGHTS = {
  left: 25 / 85,
  center: 35 / 85,
  right: 25 / 85,
} as const;

/** Poisson probability mass function: P(X = k | λ). */
export function poissonPmf(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 2; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

/** Compute full scoreline probability matrix and derive outcome probabilities. */
export function computeOutcomeProbabilities(
  homeXG: number,
  awayXG: number,
  maxGoals: number = MAX_GOALS
): { homeWin: number; draw: number; awayWin: number } {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;

  for (let h = 0; h <= maxGoals; h++) {
    const pH = poissonPmf(homeXG, h);
    for (let a = 0; a <= maxGoals; a++) {
      const pA = poissonPmf(awayXG, a);
      const p = pH * pA;
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
    }
  }

  // Normalize (truncate tail beyond maxGoals)
  const total = homeWin + draw + awayWin;
  return { homeWin: homeWin / total, draw: draw / total, awayWin: awayWin / total };
}

export function calculateMatchPrediction(
  homeRatings: TeamRatings,
  awayRatings: TeamRatings,
  homeAdvantage: number = DEFAULT_HOME_ADVANTAGE
): MatchPrediction {
  // Official Hattrick rule: home advantage applies ONLY to midfield.
  const adjustedHomeRatings: TeamRatings = {
    ...homeRatings,
    midfield: homeRatings.midfield * homeAdvantage,
  };

  // Displayed ball possession based on midfield ratings
  const totalMidfield = adjustedHomeRatings.midfield + awayRatings.midfield;
  const homePossession = totalMidfield > 0 ? adjustedHomeRatings.midfield / totalMidfield : 0.5;

  // Non-linear sector conversion probability: 0.92 * att^3.5 / (att^3.5 + def^3.5)
  const sectorProb = (attack: number, defense: number) => {
    const a = Math.max(0, attack);
    const d = Math.max(0, defense);
    if (a === 0 && d === 0) return 0;
    const aPow = Math.pow(a, CONVERSION_EXPONENT);
    const dPow = Math.pow(d, CONVERSION_EXPONENT);
    return CONVERSION_SCALE * (aPow / (aPow + dPow + SECTOR_EPSILON));
  };

  // Weighted average across field chance distribution (35% center, 25% left, 25% right)
  const avgHome =
    sectorProb(adjustedHomeRatings.rightAttack, awayRatings.leftDefense) * SECTOR_WEIGHTS.right +
    sectorProb(adjustedHomeRatings.centralAttack, awayRatings.centralDefense) * SECTOR_WEIGHTS.center +
    sectorProb(adjustedHomeRatings.leftAttack, awayRatings.rightDefense) * SECTOR_WEIGHTS.left;

  const avgAway =
    sectorProb(awayRatings.rightAttack, adjustedHomeRatings.leftDefense) * SECTOR_WEIGHTS.right +
    sectorProb(awayRatings.centralAttack, adjustedHomeRatings.centralDefense) * SECTOR_WEIGHTS.center +
    sectorProb(awayRatings.leftAttack, adjustedHomeRatings.rightDefense) * SECTOR_WEIGHTS.left;

  // Expected goals: weighted sector conversion × possession × regular chances per match
  const expectedHomeGoals = Math.max(0, avgHome * homePossession * REGULAR_CHANCES_PER_MATCH);
  const expectedAwayGoals = Math.max(0, avgAway * (1 - homePossession) * REGULAR_CHANCES_PER_MATCH);

  // Poisson-based outcome probabilities
  const { homeWin, draw, awayWin } = computeOutcomeProbabilities(
    expectedHomeGoals,
    expectedAwayGoals
  );

  return {
    homeRatings: adjustedHomeRatings,
    awayRatings,
    homePossession,
    expectedHomeGoals,
    expectedAwayGoals,
    homeWinProbability: homeWin,
    drawProbability: draw,
    awayWinProbability: awayWin,
  };
}