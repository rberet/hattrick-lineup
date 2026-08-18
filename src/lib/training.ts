import type { Player } from '@/types/hattrick';

/**
 * Hattrick training advisory model.
 *
 * Estimates follow the official Hattrick training rules (wiki.hattrick.org):
 * full weekly training at 100% intensity lifts a main skill by about one level
 * every 8 weeks, reduced by age (players peak at ~17 and slow down into their
 * late twenties), form and stamina factors. Stamina/conditioning trains faster
 * (~0.25 level/week at full intensity) and is capped by the player's form.
 */

/** Trainable skill areas (goalkeeping is mutually exclusive with outfield training) */
export type TrainingType =
  | 'defending'
  | 'wing'
  | 'playmaking'
  | 'scoring'
  | 'passing'
  | 'setPieces'
  | 'stamina'
  | 'goalkeeping';

/** Training intensity 1-10, displayed as 10%-100% in Hattrick */
export type TrainingIntensity = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** Map a training type to the player skill it improves */
export const TRAINING_TO_SKILL: Record<TrainingType, keyof Player['skills']> = {
  defending: 'defending',
  wing: 'winger',
  playmaking: 'playmaking',
  scoring: 'scoring',
  passing: 'passing',
  setPieces: 'setPieces',
  stamina: 'stamina',
  goalkeeping: 'keeper',
};

/** Hattrick form factor table (1 = disastrous ... 8 = formidable) */
export const FORM_FACTOR: Record<number, number> = {
  1: 0.33,
  2: 0.43,
  3: 0.53,
  4: 0.63,
  5: 0.73,
  6: 0.83,
  7: 0.92,
  8: 1.0,
};

/** Hattrick stamina factor table */
export const STAMINA_FACTOR: Record<number, number> = {
  1: 0.33,
  2: 0.43,
  3: 0.53,
  4: 0.63,
  5: 0.73,
  6: 0.83,
  7: 0.92,
  8: 1.0,
};

/** Broad role a player fills, inferred from his skill profile */
export type PlayerRole =
  | 'keeper'
  | 'wingBack'
  | 'centralDefender'
  | 'innerMidfield'
  | 'winger'
  | 'forward';

/** Skill targets for each role (a "competitive" level worth training towards) */
const ROLE_BENCHMARKS: Record<PlayerRole, Partial<Record<TrainingType, number>>> = {
  keeper: { goalkeeping: 12, defending: 9, setPieces: 8 },
  wingBack: { wing: 11, defending: 10, playmaking: 8, passing: 8, stamina: 9 },
  centralDefender: { defending: 12, playmaking: 8, passing: 8, setPieces: 8 },
  innerMidfield: { playmaking: 11, passing: 10, defending: 8, scoring: 7 },
  winger: { wing: 12, playmaking: 8, passing: 8, scoring: 8, stamina: 8 },
  forward: { scoring: 11, passing: 8, setPieces: 8, wing: 7 },
};

/** How relevant each training type is for the player's role (multiplier) */
const ROLE_RELEVANCE: Record<PlayerRole, Partial<Record<TrainingType, number>>> = {
  keeper: { goalkeeping: 2, defending: 1.2, setPieces: 1.1 },
  wingBack: { wing: 1.8, defending: 1.4, playmaking: 1.2, passing: 1.2, stamina: 1.3 },
  centralDefender: { defending: 2, playmaking: 1.3, passing: 1.2, setPieces: 1.2 },
  innerMidfield: { playmaking: 1.8, passing: 1.5, defending: 1.1, scoring: 1.1, stamina: 1.1 },
  winger: { wing: 2, playmaking: 1.3, passing: 1.2, scoring: 1.2, stamina: 1.2 },
  forward: { scoring: 2, passing: 1.2, setPieces: 1.3, wing: 1.1 },
};

/** Days of the week a routine runs on, per number of weekly sessions */
const SESSION_DAY_PATTERNS: Record<number, number[]> = {
  1: [2],
  2: [1, 4],
  3: [1, 3, 5],
};

/** Like Hattrick's training week, a plan is always a weekly routine */
export interface TrainingSession {
  day: number; // 0 = Monday ... 6 = Sunday
  intensity: TrainingIntensity;
}

export interface TrainingPlan {
  id: string;
  playerId: string;
  skill: TrainingType;
  createdAt: string;
  currentLevel: number;
  targetLevel: number;
  /** Planned duration in (Hattrick) training weeks */
  weeks: number;
  intensity: TrainingIntensity;
  sessionsPerWeek: number;
  /** One representative training week, repeated every week of the plan */
  sessions: TrainingSession[];
  status: 'active' | 'completed' | 'cancelled';
}

export interface TrainingRecommendation {
  playerId: string;
  playerName: string;
  role: PlayerRole;
  recommendedSkill: TrainingType;
  currentLevel: number;
  targetLevel: number;
  skillGap: number;
  recommendedIntensity: TrainingIntensity;
  sessionsPerWeek: number;
  expectedWeeklyGain: number;
  estimatedWeeksToTarget: number;
  priority: 'high' | 'medium' | 'low';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Age factor: younger players train faster (Hattrick aging curve) */
export function getAgeTrainingFactor(age: number): number {
  if (age <= 17) return 1.5;
  if (age <= 18) return 1.4;
  if (age <= 19) return 1.3;
  if (age <= 20) return 1.2;
  if (age <= 21) return 1.1;
  if (age <= 23) return 1.0;
  if (age <= 25) return 0.9;
  if (age <= 27) return 0.8;
  if (age <= 29) return 0.7;
  if (age <= 31) return 0.55;
  if (age <= 33) return 0.4;
  return 0.25;
}

export function getStaminaTrainingFactor(stamina: number): number {
  return STAMINA_FACTOR[clamp(stamina, 1, 8)] ?? 0.73;
}

export function getFormTrainingFactor(form: number): number {
  return FORM_FACTOR[clamp(form, 1, 8)] ?? 0.73;
}

/**
 * Expected skill gain per training week.
 * Base: 5 levels over 8 weeks at 100% intensity => 0.625 level/week is the
 * Hattrick ceiling we calibrate towards; here we use a conservative base of
 * 0.20 level/week for outfield skills (main-skill training) and 0.25 for
 * stamina, scaled by intensity, age, form and stamina factors.
 */
export function calculateWeeklyGain(
  intensity: TrainingIntensity,
  age: number,
  form: number,
  stamina: number,
  isStaminaTraining: boolean
): number {
  const baseGain = isStaminaTraining ? 0.25 : 0.2;
  const intensityFactor = intensity / 10;
  const ageFactor = getAgeTrainingFactor(age);
  const formFactor = getFormTrainingFactor(form);
  const staminaFactor = getStaminaTrainingFactor(stamina);

  return baseGain * intensityFactor * ageFactor * formFactor * staminaFactor;
}

/** Number of training weeks needed to close a gap, Infinity when untrainable */
export function estimateWeeksToTarget(
  currentLevel: number,
  targetLevel: number,
  weeklyGain: number
): number {
  const gap = targetLevel - currentLevel;
  if (gap <= 0) return 0;
  if (weeklyGain <= 0) return Number.POSITIVE_INFINITY;
  return Math.ceil(gap / weeklyGain);
}

/** Infer the broad role a player fills from his skill profile */
export function inferPlayerRole(player: Player): PlayerRole {
  const s = player.skills;

  if (s.keeper >= 8 && s.keeper >= s.defending) return 'keeper';
  if (s.scoring > s.winger && s.scoring > s.playmaking && s.scoring > s.defending) return 'forward';
  if (s.playmaking > s.winger && s.playmaking > s.scoring + 1 && s.playmaking > s.defending) {
    return 'innerMidfield';
  }
  if (s.defending > s.playmaking + 1 && s.defending > s.winger + 1 && s.defending >= s.scoring) {
    return 'centralDefender';
  }
  if (s.defending >= 5 || s.winger >= s.playmaking) return 'winger';
  return 'wingBack';
}

const TRAINABLE_SKILLS: TrainingType[] = [
  'defending',
  'wing',
  'playmaking',
  'scoring',
  'passing',
  'setPieces',
  'stamina',
  'goalkeeping',
];

const PRIORITY_THRESHOLD_HIGH = 22;
const PRIORITY_THRESHOLD_MEDIUM = 10;

/**
 * Recommend what one player should train: the highest-yield trainable skill
 * given his role, age, form and current levels. Returns null when the player
 * cannot train (injured, suspended) or when nothing is worth training.
 */
export function analyzePlayerForTraining(player: Player): TrainingRecommendation | null {
  if (player.injuryLevel > 0 || player.cards >= 2) return null;

  const role = inferPlayerRole(player);
  const benchmarks = ROLE_BENCHMARKS[role];

  let best: TrainingRecommendation | null = null;
  let bestScore = 0;

  for (const skill of TRAINABLE_SKILLS) {
    if (skill === 'goalkeeping' && role !== 'keeper') continue;
    if (skill === 'stamina' && player.skills.stamina >= 8) continue;

    const skillKey = TRAINING_TO_SKILL[skill];
    const currentLevel = player.skills[skillKey];
    const targetLevel = benchmarks[skill] ?? currentLevel + 2;
    const skillGap = targetLevel - currentLevel;
    if (skillGap <= 0) continue;

    // Aim high on real gaps, but protect veterans, bad form and fragile stamina
    let intensity = clamp(Math.round(3 + skillGap * 1.6), 1, 10) as TrainingIntensity;
    if (player.age >= 28) intensity = Math.min(intensity, 7) as TrainingIntensity;
    if (player.age >= 32) intensity = Math.min(intensity, 5) as TrainingIntensity;
    if (player.form <= 4) intensity = Math.min(intensity, 6) as TrainingIntensity;
    if (skill === 'stamina') intensity = Math.min(intensity, 7) as TrainingIntensity;

    const weeklyGain = calculateWeeklyGain(
      intensity,
      player.age,
      player.form,
      player.skills.stamina,
      skill === 'stamina'
    );
    const weeks = estimateWeeksToTarget(currentLevel, targetLevel, weeklyGain);

    const ageFactor = getAgeTrainingFactor(player.age);
    const formFactor = getFormTrainingFactor(player.form);
    const relevance = ROLE_RELEVANCE[role][skill] ?? 1;

    // Bigger gap, younger body, better form and role-fit training win
    const score = skillGap * 7 * ageFactor * formFactor * relevance;

    if (score > bestScore) {
      bestScore = score;
      const sessionsPerWeek = skill === 'stamina' ? 3 : 2;
      best = {
        playerId: player.id,
        playerName: `${player.firstName} ${player.lastName}`,
        role,
        recommendedSkill: skill,
        currentLevel,
        targetLevel,
        skillGap,
        recommendedIntensity: intensity,
        sessionsPerWeek,
        expectedWeeklyGain: weeklyGain,
        estimatedWeeksToTarget: weeks,
        priority:
          score >= PRIORITY_THRESHOLD_HIGH
            ? 'high'
            : score >= PRIORITY_THRESHOLD_MEDIUM
              ? 'medium'
              : 'low',
      };
    }
  }

  return best;
}

const PRIORITY_WEIGHT: Record<TrainingRecommendation['priority'], number> = {
  high: 3,
  medium: 2,
  low: 1,
};

/** Recommendations for the whole squad, best first */
export function getSquadRecommendations(players: Player[]): TrainingRecommendation[] {
  return players
    .map((player) => analyzePlayerForTraining(player))
    .filter((rec): rec is TrainingRecommendation => rec !== null)
    .sort((a, b) => {
      const byPriority = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (byPriority !== 0) return byPriority;
      if (!Number.isFinite(a.estimatedWeeksToTarget)) return 1;
      if (!Number.isFinite(b.estimatedWeeksToTarget)) return -1;
      const byWeeks = a.estimatedWeeksToTarget - b.estimatedWeeksToTarget;
      if (byWeeks !== 0) return byWeeks;
      return a.playerName.localeCompare(b.playerName);
    });
}

/**
 * Turn a recommendation into a concrete weekly training plan.
 * The schedule is one representative Hattrick training week (the same routine
 * repeats each week) so the plan stays compact even for long training cycles.
 */
export function generateTrainingPlan(rec: TrainingRecommendation): TrainingPlan {
  const weeks = Number.isFinite(rec.estimatedWeeksToTarget)
    ? Math.max(1, Math.ceil(rec.estimatedWeeksToTarget))
    : 52;

  const dayPattern = SESSION_DAY_PATTERNS[rec.sessionsPerWeek] ?? SESSION_DAY_PATTERNS[2];

  return {
    id: `plan-${rec.playerId}-${rec.recommendedSkill}-${Date.now().toString(36)}`,
    playerId: rec.playerId,
    skill: rec.recommendedSkill,
    createdAt: new Date().toISOString(),
    currentLevel: rec.currentLevel,
    targetLevel: rec.targetLevel,
    weeks,
    intensity: rec.recommendedIntensity,
    sessionsPerWeek: rec.sessionsPerWeek,
    sessions: dayPattern.map((day) => ({
      day,
      intensity: rec.recommendedIntensity,
    })),
    status: 'active',
  };
}