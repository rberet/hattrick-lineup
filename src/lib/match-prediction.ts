import { TeamRatings, MatchPrediction, TacticType } from '@/types/hattrick';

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

export interface MatchPredictionOptions {
  homeTactic?: TacticType;
  homeTacticLevel?: number;
  awayTactic?: TacticType;
  awayTacticLevel?: number;
}

/**
 * Compute sector chance weights after applying AIM (redirects wing -> center)
 * or AoW (redirects center -> wings) according to tactic level.
 */
function getEffectiveSectorWeights(
  tactic: TacticType = 'normal',
  tacticLevel: number = 0
): { left: number; center: number; right: number } {
  const level = Math.max(0, tacticLevel);
  if (tactic === 'attackInTheMiddle') {
    const redirectShare = Math.min(0.45, 0.12 + level * 0.018);
    const shiftedLeft = SECTOR_WEIGHTS.left * redirectShare;
    const shiftedRight = SECTOR_WEIGHTS.right * redirectShare;
    return {
      left: SECTOR_WEIGHTS.left - shiftedLeft,
      center: SECTOR_WEIGHTS.center + shiftedLeft + shiftedRight,
      right: SECTOR_WEIGHTS.right - shiftedRight,
    };
  }
  if (tactic === 'attackOnWings') {
    const redirectShare = Math.min(0.45, 0.12 + level * 0.018);
    const shiftedCenter = SECTOR_WEIGHTS.center * redirectShare;
    return {
      left: SECTOR_WEIGHTS.left + shiftedCenter / 2,
      center: SECTOR_WEIGHTS.center - shiftedCenter,
      right: SECTOR_WEIGHTS.right + shiftedCenter / 2,
    };
  }
  return { ...SECTOR_WEIGHTS };
}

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
  homeAdvantage: number = DEFAULT_HOME_ADVANTAGE,
  options: MatchPredictionOptions = {}
): MatchPrediction {
  const {
    homeTactic = 'normal',
    homeTacticLevel = 0,
    awayTactic = 'normal',
    awayTacticLevel = 0,
  } = options;

  // Official Hattrick rule: home advantage applies ONLY to midfield.
  const adjustedHomeRatings: TeamRatings = {
    ...homeRatings,
    midfield: homeRatings.midfield * homeAdvantage,
  };

  // Displayed ball possession based on midfield ratings
  const totalMidfield = adjustedHomeRatings.midfield + awayRatings.midfield;
  const homePossession = totalMidfield > 0 ? adjustedHomeRatings.midfield / totalMidfield : 0.5;
  const awayPossession = 1 - homePossession;

  // Non-linear sector conversion probability: 0.92 * att^3.5 / (att^3.5 + def^3.5)
  const sectorProb = (attack: number, defense: number) => {
    const a = Math.max(0, attack);
    const d = Math.max(0, defense);
    if (a === 0 && d === 0) return 0;
    const aPow = Math.pow(a, CONVERSION_EXPONENT);
    const dPow = Math.pow(d, CONVERSION_EXPONENT);
    return CONVERSION_SCALE * (aPow / (aPow + dPow + SECTOR_EPSILON));
  };

  // Effective chance distribution per team (accounts for AIM / AoW redirection)
  const homeWeights = getEffectiveSectorWeights(homeTactic, homeTacticLevel);
  const awayWeights = getEffectiveSectorWeights(awayTactic, awayTacticLevel);

  const avgHome =
    sectorProb(adjustedHomeRatings.rightAttack, awayRatings.leftDefense) * homeWeights.right +
    sectorProb(adjustedHomeRatings.centralAttack, awayRatings.centralDefense) * homeWeights.center +
    sectorProb(adjustedHomeRatings.leftAttack, awayRatings.rightDefense) * homeWeights.left;

  const avgAway =
    sectorProb(awayRatings.rightAttack, adjustedHomeRatings.leftDefense) * awayWeights.right +
    sectorProb(awayRatings.centralAttack, adjustedHomeRatings.centralDefense) * awayWeights.center +
    sectorProb(awayRatings.leftAttack, adjustedHomeRatings.rightDefense) * awayWeights.left;

  // Pressing reduces regular chances for BOTH sides
  let chanceMultiplier = 1;
  if (homeTactic === 'pressing') {
    chanceMultiplier *= 1 - Math.min(0.3, 0.06 + Math.max(0, homeTacticLevel) * 0.012);
  }
  if (awayTactic === 'pressing') {
    chanceMultiplier *= 1 - Math.min(0.3, 0.06 + Math.max(0, awayTacticLevel) * 0.012);
  }

  const totalChances = REGULAR_CHANCES_PER_MATCH * chanceMultiplier;
  const homeRegularChances = homePossession * totalChances;
  const awayRegularChances = awayPossession * totalChances;

  // Counter-Attacks: when the CA side has <50% possession, missed opponent chances
  // can trigger bonus counter-attacks proportional to CA tactic level.
  let homeCaChances = 0;
  let awayCaChances = 0;
  if (homeTactic === 'counterAttacks' && homePossession < 0.5) {
    const awayMissed = awayRegularChances * (1 - avgAway);
    const caTriggerRate = Math.min(0.5, 0.1 + Math.max(0, homeTacticLevel) * 0.02);
    homeCaChances = awayMissed * caTriggerRate;
  }
  if (awayTactic === 'counterAttacks' && awayPossession < 0.5) {
    const homeMissed = homeRegularChances * (1 - avgHome);
    const caTriggerRate = Math.min(0.5, 0.1 + Math.max(0, awayTacticLevel) * 0.02);
    awayCaChances = homeMissed * caTriggerRate;
  }

  // Long Shots: converts up to 30% of regular chances into long-shot attempts
  // whose conversion depends on the team's Long Shots tactic level.
  const applyLongShots = (regularChances: number, avgSectorConv: number, tactic: TacticType, level: number) => {
    if (tactic !== 'longShots') return regularChances * avgSectorConv;
    const lsShare = 0.3;
    const lsConversion = Math.min(0.55, Math.max(0.08, 0.12 + Math.max(0, level) * 0.022));
    return regularChances * ((1 - lsShare) * avgSectorConv + lsShare * lsConversion);
  };

  const expectedHomeGoals = Math.max(
    0,
    applyLongShots(homeRegularChances, avgHome, homeTactic, homeTacticLevel) + homeCaChances * avgHome
  );
  const expectedAwayGoals = Math.max(
    0,
    applyLongShots(awayRegularChances, avgAway, awayTactic, awayTacticLevel) + awayCaChances * avgAway
  );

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