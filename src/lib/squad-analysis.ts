import type { Player, Position } from '@/types/hattrick';
import { getBestOrderForPosition } from '@/lib/ratings';

/** Localized reason strings for release assessments (with parameter support) */
export interface ReasonStrings {
  lowPeakRating: (rating: string) => string;
  limitedVersatility: string;
  limitedPotential: string;
  weakForm: (form: number) => string;
  lowTsi: string;
  poorWageEfficiency: string;
  injuredWeeks: (weeks: number) => string;
  suspended: string;
  lowerOverallValue: string;
}

export const DEFAULT_REASON_STRINGS: ReasonStrings = {
  lowPeakRating: (rating) => `Low peak rating (${rating})`,
  limitedVersatility: 'Limited versatility',
  limitedPotential: 'Limited development potential',
  weakForm: (form) => `Weak form (${form})`,
  lowTsi: 'TSI among the lowest in the roster',
  poorWageEfficiency: 'Poor wage-to-performance ratio',
  injuredWeeks: (weeks) => `Injured for ${weeks} more weeks`,
  suspended: 'Suspended',
  lowerOverallValue: 'Relatively lower overall value in the roster',
};

export type ReleaseRecommendation = 'release' | 'review' | 'keep';

export interface ReleaseAssessment {
  player: Player;
  rank: number;
  retentionScore: number;
  recommendation: ReleaseRecommendation;
  bestPosition: Position;
  bestRating: number;
  versatilityRating: number;
  wageEfficiencyPercentile: number;
  reasons: string[];
}

const ANALYZED_POSITIONS: Position[] = [
  'keeper',
  'centralDefender',
  'rightBack',
  'innerMidfield',
  'rightWinger',
  'centralForward',
];

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function percentile(values: number[], value: number): number {
  if (values.length <= 1) return 50;
  const lower = values.filter((candidate) => candidate < value).length;
  const equal = values.filter((candidate) => candidate === value).length;
  return ((lower + Math.max(0, equal - 1) / 2) / (values.length - 1)) * 100;
}

function availabilityScore(player: Player): number {
  if (player.cards >= 2) return 20;
  if (player.injuryLevel > 0) return clamp(40 - player.injuryLevel * 10);
  if (player.injuryLevel === 0) return 70;
  return 100;
}

export function assessReleaseCandidates(
  players: Player[],
  reasonsStrings: ReasonStrings = DEFAULT_REASON_STRINGS
): ReleaseAssessment[] {
  if (players.length === 0) return [];

  const raw = players.map((player) => {
    const positionRatings = ANALYZED_POSITIONS.map((position) => ({
      position,
      rating: getBestOrderForPosition(player, position).score,
    })).sort((a, b) => b.rating - a.rating);
    const best = positionRatings[0];
    const versatilityRating =
      positionRatings.slice(0, 3).reduce((total, item) => total + item.rating, 0) / 3;

    return {
      player,
      bestPosition: best.position,
      bestRating: best.rating,
      versatilityRating,
      wageEfficiency: best.rating / (player.salary / 1000 + 1),
    };
  });

  const tsiValues = raw.map(({ player }) => player.tsi);
  const wageEfficiencyValues = raw.map(({ wageEfficiency }) => wageEfficiency);

  const scored = raw.map((item) => {
    const { player, bestRating, versatilityRating } = item;
    const tsiPercentile = percentile(tsiValues, player.tsi);
    const wageEfficiencyPercentile = percentile(wageEfficiencyValues, item.wageEfficiency);
    const potentialScore = clamp(((35 - player.age) / 18) * 100);

    const retentionScore =
      clamp((bestRating / 10) * 100) * 0.32 +
      clamp((versatilityRating / 10) * 100) * 0.16 +
      potentialScore * 0.12 +
      clamp((player.form / 8) * 100) * 0.08 +
      clamp((player.experience / 10) * 100) * 0.05 +
      tsiPercentile * 0.1 +
      wageEfficiencyPercentile * 0.08 +
      availabilityScore(player) * 0.05 +
      (player.specialty === 'none' ? 0 : 100) * 0.02 +
      clamp((player.loyalty / 20) * 100) * 0.02;

    const reasons: string[] = [];
    if (bestRating < 5) reasons.push(reasonsStrings.lowPeakRating(bestRating.toFixed(1)));
    if (versatilityRating < 4.5) reasons.push(reasonsStrings.limitedVersatility);
    if (player.age >= 29) reasons.push(reasonsStrings.limitedPotential);
    if (player.form <= 4) reasons.push(reasonsStrings.weakForm(player.form));
    if (tsiPercentile <= 20) reasons.push(reasonsStrings.lowTsi);
    if (wageEfficiencyPercentile <= 25 && player.salary > 0) reasons.push(reasonsStrings.poorWageEfficiency);
    if (player.injuryLevel > 0) reasons.push(reasonsStrings.injuredWeeks(player.injuryLevel));
    if (player.cards >= 2) reasons.push(reasonsStrings.suspended);

    return {
      ...item,
      retentionScore,
      wageEfficiencyPercentile,
      reasons,
    };
  }).sort((a, b) => a.retentionScore - b.retentionScore);

  const releaseSlots = players.length >= 5 ? Math.max(1, Math.floor(players.length * 0.2)) : 0;
  // For small squads (2-4 players), still allow review recommendations
  const reviewSlots =
    players.length >= 3 ? Math.max(1, Math.ceil(players.length * 0.2)) : players.length;

  return scored.map((item, index) => {
    let recommendation: ReleaseRecommendation = 'keep';
    if (index < releaseSlots && item.retentionScore < 50) recommendation = 'release';
    else if (index < releaseSlots + reviewSlots || item.retentionScore < 60) recommendation = 'review';

    return {
      player: item.player,
      rank: index + 1,
      retentionScore: Math.round(item.retentionScore * 10) / 10,
      recommendation,
      bestPosition: item.bestPosition,
      bestRating: item.bestRating,
      versatilityRating: item.versatilityRating,
      wageEfficiencyPercentile: item.wageEfficiencyPercentile,
      reasons: item.reasons.length > 0 ? item.reasons : [reasonsStrings.lowerOverallValue],
    };
  });
}
