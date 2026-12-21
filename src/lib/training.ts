import type { Player } from '@/types/hattrick';
import { FORM_FACTOR_BY_LEVEL, factorFromTable } from '@/lib/skill-factors';

/**
 * Hattrick training advisory model, aligned with the real Hattrick training
 * page (Club > Training) so the app can tell the manager exactly what to
 * select there after importing players.
 *
 * On the real page the manager chooses three things:
 *   1. Tip treninga  - one of the 11 training types below.
 *   2. Intenzitet treninga - a 0-100% intensity slider (also affects team spirit).
 *   3. Izdržljivost - the share of weekly training spent on stamina (0-25% typical).
 *
 * Training-type effects follow wiki.hattrick.org:
 *   - focused: one skill, best speed (mode factor 1.0);
 *   - extended: one skill across more positions, slightly slower (factor 0.7);
 *   - combined: scoring + set pieces for everyone, noticeably slower (factor 0.5).
 */

export type SkillKey = keyof Player['skills'];
export type TrainingMode = 'focused' | 'extended' | 'combined';

/** Localized-label key for a Hattrick training type */
export type TrainingTypeKey =
  | 'setPieces'
  | 'defending'
  | 'scoring'
  | 'wing'
  | 'scoringSetPieces'
  | 'passing'
  | 'playmaking'
  | 'goalkeeping'
  | 'passingExtended'
  | 'defendingExtended'
  | 'wingExtended';

export interface HattrickTrainingType {
  /** Hattrick's internal training-type id (2..12) */
  id: number;
  /** Stable key used to look up the localized label (trainingType.{key}) */
  key: TrainingTypeKey;
  mode: TrainingMode;
  /** The primary skill this type improves */
  mainSkill: SkillKey;
}

/** The 11 training types shown on the Hattrick training page */
export const HATTRICK_TRAINING_TYPES: HattrickTrainingType[] = [
  { id: 2, key: 'setPieces', mode: 'focused', mainSkill: 'setPieces' },
  { id: 3, key: 'defending', mode: 'focused', mainSkill: 'defending' },
  { id: 4, key: 'scoring', mode: 'focused', mainSkill: 'scoring' },
  { id: 5, key: 'wing', mode: 'focused', mainSkill: 'winger' },
  { id: 6, key: 'scoringSetPieces', mode: 'combined', mainSkill: 'scoring' },
  { id: 7, key: 'passing', mode: 'focused', mainSkill: 'passing' },
  { id: 8, key: 'playmaking', mode: 'focused', mainSkill: 'playmaking' },
  { id: 9, key: 'goalkeeping', mode: 'focused', mainSkill: 'keeper' },
  { id: 10, key: 'passingExtended', mode: 'extended', mainSkill: 'passing' },
  { id: 11, key: 'defendingExtended', mode: 'extended', mainSkill: 'defending' },
  { id: 12, key: 'wingExtended', mode: 'extended', mainSkill: 'winger' },
];

/** Training-speed multiplier relative to a focused type */
export const MODE_FACTOR: Record<TrainingMode, number> = {
  focused: 1,
  extended: 0.7,
  combined: 0.5,
};

/** Broad role a player fills, inferred from his skill profile */
export type PlayerRole =
  | 'keeper'
  | 'wingBack'
  | 'centralDefender'
  | 'innerMidfield'
  | 'winger'
  | 'forward';

/** Competitive skill targets per role */
const ROLE_BENCHMARKS: Record<PlayerRole, Partial<Record<SkillKey, number>>> = {
  keeper: { keeper: 12, defending: 9, setPieces: 8 },
  wingBack: { winger: 11, defending: 10, playmaking: 8, passing: 8 },
  centralDefender: { defending: 12, playmaking: 8, passing: 8, setPieces: 8 },
  innerMidfield: { playmaking: 11, passing: 10, defending: 8, scoring: 7 },
  winger: { winger: 12, playmaking: 8, passing: 8, scoring: 8 },
  forward: { scoring: 11, passing: 8, setPieces: 8, winger: 7 },
};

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
  // Wing Back: solid defending paired with winger skill (defending >= winger - 1)
  if (s.defending >= 5 && s.defending >= s.winger - 1) return 'wingBack';
  if (s.winger >= s.playmaking) return 'winger';
  return 'wingBack';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Baseline weekly skill gain for a 17-year-old at 100% effective skill training
 * (before stamina share) with a solid coach and assistant coaches, derived from
 * the official Hattrick Wiki training speed table:
 *   - Set Pieces: ~1.5 weeks/level (age-independent)
 *   - Goalkeeping / Winger: ~3 weeks/level
 *   - Passing / Scoring / Playmaking: ~4 weeks/level
 *   - Defending: ~5 weeks/level
 */
export const SKILL_BASE_WEEKLY_GAIN: Record<SkillKey, number> = {
  setPieces: 0.65,
  keeper: 0.33,
  winger: 0.33,
  passing: 0.25,
  scoring: 0.25,
  playmaking: 0.25,
  defending: 0.2,
  stamina: 0.25,
};

/**
 * Age factor: younger players train faster (~8% slower per year above 17,
 * normalized so age 17 = 1.0). Set Pieces does not depreciate with age.
 */
export function getAgeTrainingFactor(age: number, skill?: SkillKey): number {
  if (skill === 'setPieces') return 1.0;
  if (age <= 17) return 1.0;
  return Math.max(0.2, Math.pow(0.92, age - 17));
}

/**
 * @deprecated In official Hattrick rules, player form does NOT affect training speed.
 * Kept exported for backwards compatibility with form-factor lookups.
 */
export function getFormTrainingFactor(form: number): number {
  return factorFromTable(FORM_FACTOR_BY_LEVEL, clamp(form, 1, 8));
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Expected skill gain per training week at a given intensity, stamina share,
 * age, skill and mode. Follows official Hattrick Wiki mechanics:
 * - Form does NOT affect training speed.
 * - Stamina share reduces the effective percentage devoted to the main skill.
 * - Different skills have different base training speeds (GK/Winger fastest, Defending slowest).
 */
export function calculateWeeklyGain(opts: {
  intensityPercent: number;
  staminaSharePercent?: number;
  age: number;
  /** Ignored per official Hattrick rules (form does not affect training speed). */
  form?: number;
  mode: TrainingMode;
  skill?: SkillKey;
  /** Optional combined assistant coach bonus (e.g. 0.35 for two level-5 coaches). */
  assistantCoachBonus?: number;
}): number {
  const base = opts.skill ? SKILL_BASE_WEEKLY_GAIN[opts.skill] : 0.25;
  const staminaShare = clamp(opts.staminaSharePercent ?? 15, 0, 100);
  const effectiveSkillShare = (100 - staminaShare) / 100;
  const staffMultiplier = 1 + Math.max(0, opts.assistantCoachBonus ?? 0);
  return (
    base *
    (opts.intensityPercent / 100) *
    effectiveSkillShare *
    getAgeTrainingFactor(opts.age, opts.skill) *
    MODE_FACTOR[opts.mode] *
    staffMultiplier
  );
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

/**
 * Recommended "Intenzitet treninga" (0-100%), lowered for aging squads and
 * poor form (mirrors the team-spirit trade-off described on the page).
 */
export function recommendIntensityPercent(players: Player[]): number {
  if (players.length === 0) return 100;
  const avgAge = average(players.map((p) => p.age));
  const avgForm = average(players.map((p) => p.form));

  let intensity = 100;
  if (avgAge >= 32) intensity = 55;
  else if (avgAge >= 28) intensity = 70;
  else if (avgAge >= 24) intensity = 85;

  if (avgForm <= 4) intensity = Math.min(intensity, 65);
  else if (avgForm <= 5) intensity = Math.min(intensity, 80);

  return clamp(Math.round(intensity / 5) * 5, 50, 100);
}

/**
 * Recommended "Izdržljivost" share (0-25%) - the weekly % spent on stamina
 * training rather than the selected skill.
 */
export function recommendStaminaSharePercent(players: Player[]): number {
  if (players.length === 0) return 10;
  const avgStamina = average(players.map((p) => p.skills.stamina));

  if (avgStamina < 5) return 25;
  if (avgStamina < 6) return 20;
  if (avgStamina < 7) return 15;
  if (avgStamina < 8) return 10;
  return 5;
}

export interface SquadTrainingRecommendation {
  type: HattrickTrainingType;
  intensityPercent: number;
  staminaSharePercent: number;
  /** Aggregate weighted skill gap the type would close (higher = more useful) */
  totalGap: number;
  /** Number of imported players whose key skill is below target */
  affectedCount: number;
  /** Weeks before the affected players reach their targets on average */
  estimatedWeeks: number;
  priority: 'high' | 'medium' | 'low';
}

/** Whether a player's role uses a given skill as a meaningful target */
function roleTargetFor(player: Player, skill: SkillKey): number | undefined {
  return ROLE_BENCHMARKS[inferPlayerRole(player)][skill];
}

function computeGap(players: Player[], type: HattrickTrainingType): { totalGap: number; affectedCount: number; avgGap: number } {
  let totalGap = 0;
  let affectedCount = 0;
  let gapSum = 0;

  for (const player of players) {
    if (player.injuryLevel > 0 || player.cards >= 2) continue;
    const target = roleTargetFor(player, type.mainSkill);
    if (target === undefined) continue;
    const gap = target - player.skills[type.mainSkill];
    if (gap <= 0) continue;

    affectedCount += 1;
    gapSum += gap;
    // Younger players are worth more (they have more years to capitalize on training)
    totalGap += gap * getAgeTrainingFactor(player.age);
  }

  return {
    totalGap,
    affectedCount,
    avgGap: affectedCount > 0 ? gapSum / affectedCount : 0,
  };
}

export interface RecommendTrainingOptions {
  /** Combined assistant coach speed bonus (e.g. 0.35 for two level-5 coaches) */
  assistantCoachBonus?: number;
}

/**
 * Rank the 11 Hattrick training types by how much they'd move the squad,
 * producing the sequence of types to select (best first).
 */
export function recommendSquadTraining(
  players: Player[],
  options: RecommendTrainingOptions = {}
): SquadTrainingRecommendation[] {
  const intensityPercent = recommendIntensityPercent(players);
  const staminaSharePercent = recommendStaminaSharePercent(players);

  const recommendations = HATTRICK_TRAINING_TYPES.map((type) => {
    const { totalGap, affectedCount, avgGap } = computeGap(players, type);

    const representativeAge = average(
      players
        .filter((p) => p.injuryLevel <= 0 && p.cards < 2 && roleTargetFor(p, type.mainSkill) !== undefined)
        .map((p) => p.age)
    );

    const weeklyGain = calculateWeeklyGain({
      intensityPercent,
      staminaSharePercent,
      age: representativeAge || 24,
      mode: type.mode,
      skill: type.mainSkill,
      assistantCoachBonus: options.assistantCoachBonus,
    });

    const estimatedWeeks =
      affectedCount > 0 ? estimateWeeksToTarget(0, avgGap, weeklyGain) : 0;

    return { type, intensityPercent, staminaSharePercent, totalGap, affectedCount, estimatedWeeks };
  });

  recommendations.sort((a, b) => b.totalGap - a.totalGap);

  return recommendations.map((rec, index) => ({
    ...rec,
    priority: index === 0 ? 'high' : index <= 2 ? 'medium' : 'low',
  }));
}

/** Imported players that would meaningfully benefit from a training type */
export function playersBenefiting(players: Player[], type: HattrickTrainingType): Player[] {
  return players.filter((player) => {
    if (player.injuryLevel > 0 || player.cards >= 2) return false;
    const target = roleTargetFor(player, type.mainSkill);
    return target !== undefined && player.skills[type.mainSkill] < target;
  });
}

/** A concrete training block the manager will select on the Hattrick page */
export interface TrainingBlock {
  id: string;
  typeKey: TrainingTypeKey;
  intensityPercent: number;
  staminaSharePercent: number;
  weeks: number;
  createdAt: string;
}

export function createTrainingBlock(rec: SquadTrainingRecommendation): TrainingBlock {
  return {
    id: `block-${rec.type.key}-${Date.now().toString(36)}`,
    typeKey: rec.type.key,
    intensityPercent: rec.intensityPercent,
    staminaSharePercent: rec.staminaSharePercent,
    weeks: Number.isFinite(rec.estimatedWeeks) ? Math.max(1, rec.estimatedWeeks) : 8,
    createdAt: new Date().toISOString(),
  };
}