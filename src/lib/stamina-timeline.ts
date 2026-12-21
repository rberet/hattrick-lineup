import type { LineupPlayer, Player, TacticType } from '@/types/hattrick';

/**
 * Official Hattrick minute-by-minute Stamina Curve & Substitution Planner.
 *
 * Uses Schum's official 5-minute stamina decay model (Hattrick Organizer
 * RatingPredictionModel.calcStamina):
 *  - Skill rating s = max(0, stamina - 1)
 *  - If s < 7:
 *      r0    = 102 + (23 / 7) * s
 *      delta = p * ((27 / 70) * s - 5.95)   (per 5 minutes)
 *  - If s >= 7:
 *      r0    = 125 + ((s - 7) * 100) / 7
 *      delta = -3.25 * p                    (per 5 minutes)
 *  - Pressing tactic multiplies decay by p = 1.1
 *  - Halftime (45') restores +18.75% (capped at r0)
 *  - Extra time (90') restores +6.25% (capped at r0)
 *  - Effective performance factor at minute m = min(1.0, r / 100)
 */

export interface StaminaTimelinePoint {
  minute: number;
  /** Average stamina retention factor (0..1) across all active starters */
  teamRetention: number;
  /** Lowest individual starter retention factor at this minute */
  minPlayerRetention: number;
}

export interface SubstitutionSuggestion {
  player: Player;
  position: LineupPlayer['position'];
  /** Minute when player's stamina factor drops below the fatigue threshold (85%) */
  fatigueMinute: number;
  /** Recommended substitution minute (clamped between 46' and 80') */
  recommendedSubMinute: number;
  /** Stamina retention at 90' if not substituted */
  retentionAt90: number;
}

export interface StaminaTimelineSummary {
  points: StaminaTimelinePoint[];
  average90Retention: number;
  end90Retention: number;
  suggestions: SubstitutionSuggestion[];
}

/**
 * Calculate official Hattrick stamina performance factor (0..1) at a given match minute.
 */
export function calculateStaminaAtMinute(
  stamina: number,
  minute: number,
  startMinute: number = 0,
  isPressing: boolean = false
): number {
  const p = isPressing ? 1.1 : 1.0;
  const s = Math.max(0, stamina - 1);

  let r0: number;
  let delta: number;
  if (s < 7) {
    r0 = 102 + (23 / 7) * s;
    delta = p * ((27 / 70) * s - 5.95);
  } else {
    r0 = 125 + ((s - 7) * 100) / 7;
    delta = -3.25 * p;
  }

  let r = r0;
  const firstHalfEnd = Math.min(45, minute);
  if (startMinute < firstHalfEnd) {
    r += ((firstHalfEnd - startMinute) * delta) / 5;
  }

  if (minute >= 45) {
    if (startMinute < 45) {
      r = Math.min(r0, r + 18.75);
    }
    const secondHalfStart = Math.max(45, startMinute);
    const secondHalfEnd = Math.min(90, minute);
    if (secondHalfStart < secondHalfEnd) {
      r += ((secondHalfEnd - secondHalfStart) * delta) / 5;
    }
  }

  if (minute >= 90) {
    if (startMinute < 90) {
      r = Math.min(r0, r + 6.25);
    }
    const extraStart = Math.max(90, startMinute);
    if (extraStart < minute) {
      r += ((minute - extraStart) * delta) / 5;
    }
  }

  return Math.max(0.1, Math.min(1, r / 100));
}

/**
 * Simulate 5-minute team stamina curve (0'..90' or 0'..120') and suggest substitutions
 * for starters whose stamina drops significantly during the match.
 */
export function simulateLineupStaminaTimeline(
  players: Player[],
  lineup: LineupPlayer[],
  tacticType: TacticType = 'normal',
  durationMinutes: 90 | 120 = 90
): StaminaTimelineSummary {
  const byId = new Map(players.map((p) => [p.id, p]));
  const active = lineup
    .map((lp) => ({ lp, player: byId.get(lp.playerId) }))
    .filter(
      (entry): entry is { lp: LineupPlayer; player: Player } =>
        Boolean(entry.player) && entry.player!.injuryLevel <= 0 && entry.player!.cards < 2
    );

  if (active.length === 0) {
    return { points: [], average90Retention: 0, end90Retention: 0, suggestions: [] };
  }

  const isPressing = tacticType === 'pressing';
  const points: StaminaTimelinePoint[] = [];

  for (let minute = 0; minute <= durationMinutes; minute += 5) {
    let sum = 0;
    let minRet = 1;
    for (const { player } of active) {
      const ret = calculateStaminaAtMinute(player.skills.stamina, minute, 0, isPressing);
      sum += ret;
      if (ret < minRet) minRet = ret;
    }
    points.push({
      minute,
      teamRetention: Math.round((sum / active.length) * 1000) / 1000,
      minPlayerRetention: Math.round(minRet * 1000) / 1000,
    });
  }

  const points90 = points.filter((pt) => pt.minute <= 90);
  const average90Retention =
    Math.round(
      (points90.reduce((s, pt) => s + pt.teamRetention, 0) / points90.length) * 1000
    ) / 1000;
  const end90Retention = points90[points90.length - 1]?.teamRetention ?? 0;

  // Identify outfield players whose stamina drops below 85% before 90'
  const suggestions: SubstitutionSuggestion[] = [];
  for (const { lp, player } of active) {
    if (lp.position === 'keeper') continue;
    const retentionAt90 = calculateStaminaAtMinute(player.skills.stamina, 90, 0, isPressing);
    if (retentionAt90 >= 0.85) continue;

    let fatigueMinute = 90;
    for (let m = 5; m <= 90; m += 5) {
      if (calculateStaminaAtMinute(player.skills.stamina, m, 0, isPressing) < 0.85) {
        fatigueMinute = m;
        break;
      }
    }

    suggestions.push({
      player,
      position: lp.position,
      fatigueMinute,
      recommendedSubMinute: Math.max(46, Math.min(80, fatigueMinute)),
      retentionAt90: Math.round(retentionAt90 * 1000) / 1000,
    });
  }

  suggestions.sort((a, b) => a.retentionAt90 - b.retentionAt90);

  return {
    points,
    average90Retention,
    end90Retention,
    suggestions,
  };
}
