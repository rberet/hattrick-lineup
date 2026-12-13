import type { Player } from '@/types/hattrick';
import { MEDIC_RECOVERY_BONUS, type HiredStaff, type StaffLevel } from '@/lib/staff';

/**
 * Official Hattrick Injury Healing Estimator.
 *
 * Per wiki.hattrick.org/wiki/Injury:
 * - Players heal every daily update (7 updates/week).
 * - Younger players heal significantly faster; players aged 40+ do not heal naturally.
 * - A level-5 Medic doubles recovery speed (+100%, +20% per level).
 * - Resilient (regainer) specialty accelerates recovery by ~15%.
 * - Displayed injury +N covers sublevels [N, N+1), so mid-sublevel is N + 0.5 weeks;
 *   a player becomes playable (bruised) once below 1.0 week, and fully healthy at 0.0.
 */

export interface HealingEstimate {
  player: Player;
  /** Daily injury-week reduction rate */
  dailyRate: number;
  /** Estimated daily updates until playable (bruised, <1.0 week) */
  daysToBruised: number;
  /** Estimated daily updates until fully healthy (0.0 weeks) */
  daysToHealthy: number;
  /** True if player is 40+ and cannot heal naturally */
  permanent: boolean;
}

const BASE_DAILY_HEAL_AT_17 = 1 / 7; // ~1.0 injury week per 7 daily updates at age 17 without medic
const RESILIENT_HEAL_MULTIPLIER = 1.15;

export function getAgeHealingFactor(age: number): number {
  if (age >= 40) return 0;
  if (age <= 17) return 1.0;
  // Smooth decay reflecting official Hattrick healing curve (~3.2% slower per year above 17)
  return Math.max(0.15, 1 - (age - 17) * 0.032);
}

export function getMedicLevelFromStaff(hiredStaff: HiredStaff[]): StaffLevel | 0 {
  const medic = hiredStaff.find((s) => s.type === 'medic');
  return medic ? medic.level : 0;
}

export function estimatePlayerHealing(
  player: Player,
  medicLevel: StaffLevel | 0 = 0
): HealingEstimate {
  if (player.injuryLevel < 0) {
    return { player, dailyRate: 0, daysToBruised: 0, daysToHealthy: 0, permanent: false };
  }

  const ageFactor = getAgeHealingFactor(player.age);
  if (ageFactor === 0) {
    return {
      player,
      dailyRate: 0,
      daysToBruised: Number.POSITIVE_INFINITY,
      daysToHealthy: Number.POSITIVE_INFINITY,
      permanent: true,
    };
  }

  const medicBonus = medicLevel !== 0 ? MEDIC_RECOVERY_BONUS[medicLevel] : 0;
  const specialtyFactor = player.specialty === 'regainer' ? RESILIENT_HEAL_MULTIPLIER : 1.0;
  const dailyRate = BASE_DAILY_HEAL_AT_17 * ageFactor * (1 + medicBonus) * specialtyFactor;

  if (player.injuryLevel === 0) {
    // Bruised (already playable), ~0.5 weeks to fully healthy
    return {
      player,
      dailyRate,
      daysToBruised: 0,
      daysToHealthy: Math.max(1, Math.ceil(0.5 / dailyRate)),
      permanent: false,
    };
  }

  // Mid-sublevel assumption: +N weeks ≈ N + 0.5 weeks remaining
  const totalWeeksRemaining = player.injuryLevel + 0.5;
  const weeksToBruised = Math.max(0, totalWeeksRemaining - 1.0);

  return {
    player,
    dailyRate,
    daysToBruised: Math.max(1, Math.ceil(weeksToBruised / dailyRate)),
    daysToHealthy: Math.max(1, Math.ceil(totalWeeksRemaining / dailyRate)),
    permanent: false,
  };
}

/**
 * Estimate exact injury sublevel from pre-injury and post-injury TSI
 * (official Hattrick Wiki formula: 10 * (1 - tsiAfter / tsiBefore)).
 */
export function estimateExactInjuryFromTsi(tsiBefore: number, tsiAfter: number): number | null {
  if (tsiBefore <= 0 || tsiAfter < 0 || tsiAfter > tsiBefore) return null;
  return Math.round(10 * (1 - tsiAfter / tsiBefore) * 100) / 100;
}
