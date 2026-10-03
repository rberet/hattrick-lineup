import { TeamRatings, MatchPrediction } from '@/types/hattrick';

// Poisson model constants (see Hattrick match-analysis conventions):
// expected goals = average sector chance × possession × BASE_GOAL_RATE × 2.
export const BASE_GOAL_RATE = 2.6;
export const SECTOR_EPSILON = 0.1;
export const DEFAULT_HOME_ADVANTAGE = 1.2;
export const MAX_GOALS = 10;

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
  // Apply home advantage
  const adjustedHomeRatings = {
    midfield: homeRatings.midfield * homeAdvantage,
    rightDefense: homeRatings.rightDefense * homeAdvantage,
    centralDefense: homeRatings.centralDefense * homeAdvantage,
    leftDefense: homeRatings.leftDefense * homeAdvantage,
    rightAttack: homeRatings.rightAttack * homeAdvantage,
    centralAttack: homeRatings.centralAttack * homeAdvantage,
    leftAttack: homeRatings.leftAttack * homeAdvantage,
  };

  // Calculate possession based on midfield
  const totalMidfield = adjustedHomeRatings.midfield + awayRatings.midfield;
  const homePossession = totalMidfield > 0 ? adjustedHomeRatings.midfield / totalMidfield : 0.5;

  // Attack vs defense per sector → sector scoring probability
  const sectorProb = (attack: number, defense: number) =>
    attack / (attack + defense + SECTOR_EPSILON);

  const homeSectorProbs = [
    sectorProb(adjustedHomeRatings.rightAttack, awayRatings.leftDefense),
    sectorProb(adjustedHomeRatings.centralAttack, awayRatings.centralDefense),
    sectorProb(adjustedHomeRatings.leftAttack, awayRatings.rightDefense),
  ];
  const awaySectorProbs = [
    sectorProb(awayRatings.rightAttack, adjustedHomeRatings.leftDefense),
    sectorProb(awayRatings.centralAttack, adjustedHomeRatings.centralDefense),
    sectorProb(awayRatings.leftAttack, adjustedHomeRatings.rightDefense),
  ];

  // Expected goals: average sector chance quality × possession × base goal rate
  const avgHome = (homeSectorProbs[0] + homeSectorProbs[1] + homeSectorProbs[2]) / 3;
  const avgAway = (awaySectorProbs[0] + awaySectorProbs[1] + awaySectorProbs[2]) / 3;
  const expectedHomeGoals = Math.max(0, avgHome * homePossession * BASE_GOAL_RATE * 2);
  const expectedAwayGoals = Math.max(0, avgAway * (1 - homePossession) * BASE_GOAL_RATE * 2);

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