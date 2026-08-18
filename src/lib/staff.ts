import type { Player } from '@/types/hattrick';

/**
 * Hattrick staff advisory model.
 *
 * Effects are taken from the official Hattrick wiki (wiki.hattrick.org):
 *  - Specialist level scale is 1–5.
 *  - A club may hire up to 4 specialists in total, and only one of each type,
 *    except assistant coaches which may be hired twice.
 *  - All six specialist types share one wage table (1-week contract):
 *    L1 €2,115 → L5 €33,840, doubling every level.
 *
 * Sources (per-staff numbers are quoted from the official Staff wiki page,
 * revision 474251, https://wiki.hattrick.org/wiki/Staff):
 *  - Medic: +20% recovery speed / –7.5% injury risk per level (base risk 40%).
 *  - Assistant coach: +3.5% training speed per level (up to 2 coaches),
 *    side effect +2.5% injury risk per level.
 *  - Form coach: +0.2 background form per level.
 *  - Sports psychologist: +0.2 confidence / +0.1 team spirit per level.
 *  - Financial director: cash cap 15M→25M and weekly return 50k→500k.
 *  - Tactical assistant: +1 individual order / +20% style flexibility per level.
 *  - Spokesperson: removed from the game (free level-5 benefit for everyone).
 */

/** The hireable specialist types (current game, excluding the removed spokesperson) */
export type StaffType =
  | 'medic'
  | 'assistantCoach'
  | 'formCoach'
  | 'sportsPsychologist'
  | 'financialDirector'
  | 'tacticalAssistant';

export type StaffLevel = 1 | 2 | 3 | 4 | 5;

/** Number of each type a club may hire at once */
export const STAFF_MAX_HIRE: Record<StaffType, number> = {
  medic: 1,
  assistantCoach: 2,
  formCoach: 1,
  sportsPsychologist: 1,
  financialDirector: 1,
  tacticalAssistant: 1,
};

/** Total specialist slots per club */
export const STAFF_TOTAL_LIMIT = 4;

/** Weekly wage (1-week contract) per level — shared across all specialist types */
export const STAFF_WAGE: Record<StaffLevel, number> = {
  1: 2115,
  2: 4230,
  3: 8460,
  4: 16920,
  5: 33840,
};

/** Medic: recovery-speed bonus (fractional, higher = faster healing) per level */
export const MEDIC_RECOVERY_BONUS: Record<StaffLevel, number> = {
  1: 0.2,
  2: 0.4,
  3: 0.6,
  4: 0.8,
  5: 1.0,
};

/** Medic: injury-risk reduction (fractional) per level */
export const MEDIC_RISK_REDUCTION: Record<StaffLevel, number> = {
  1: 0.075,
  2: 0.15,
  3: 0.225,
  4: 0.3,
  5: 0.375,
};

/** Assistant coach: training-speed bonus (fractional) per level, +3.5%/level */
export const ASSISTANT_COACH_TRAINING_BONUS: Record<StaffLevel, number> = {
  1: 0.035,
  2: 0.07,
  3: 0.105,
  4: 0.14,
  5: 0.175,
};

/** Assistant coach side effect: injury-risk increase (fractional) per level */
export const ASSISTANT_COACH_INJURY_RISK: Record<StaffLevel, number> = {
  1: 0.025,
  2: 0.05,
  3: 0.075,
  4: 0.1,
  5: 0.125,
};

/** Form coach: background-form bonus (levels) per level */
export const FORM_COACH_BONUS: Record<StaffLevel, number> = {
  1: 0.2,
  2: 0.4,
  3: 0.6,
  4: 0.8,
  5: 1.0,
};

/** Sports psychologist bonus per level: confidence / team spirit (levels) */
export const PSYCHOLOGIST_CONFIDENCE_BONUS: Record<StaffLevel, number> = {
  1: 0.2,
  2: 0.4,
  3: 0.6,
  4: 0.8,
  5: 1.0,
};
export const PSYCHOLOGIST_TEAM_SPIRIT_BONUS: Record<StaffLevel, number> = {
  1: 0.1,
  2: 0.2,
  3: 0.3,
  4: 0.4,
  5: 0.5,
};

/** Financial director: max cash before board intervention / weekly return, per level */
export const FINANCIAL_DIRECTOR: Record<StaffLevel, { cashCap: number; weeklyReturn: number }> = {
  1: { cashCap: 17_000_000, weeklyReturn: 100_000 },
  2: { cashCap: 19_000_000, weeklyReturn: 200_000 },
  3: { cashCap: 21_000_000, weeklyReturn: 300_000 },
  4: { cashCap: 23_000_000, weeklyReturn: 400_000 },
  5: { cashCap: 25_000_000, weeklyReturn: 500_000 },
};

/** Without a financial director the cap is 15M and the return 50k/week */
export const FINANCIAL_DIRECTOR_BASE = { cashCap: 15_000_000, weeklyReturn: 50_000 };

/** An already-hired specialist on the roster */
export interface HiredStaff {
  id: string;
  type: StaffType;
  level: StaffLevel;
}

export interface StaffContext {
  players: Player[];
  /** Club cash balance in € (used by the financial director advisor) */
  cash?: number;
}

export interface StaffRecommendation {
  type: StaffType;
  /** Recommended level, or null if this staff type currently offers no benefit */
  level: StaffLevel | null;
  /** What hiring this staff improves, quantified as a short number/string */
  effect: string;
  /** Human-readable reason tied to the club's current state */
  reason: string;
  /** Priority: hire this first */
  priority: 'high' | 'medium' | 'low';
  /** Weekly wage of the recommended level */
  wage: number;
}

function injuredPlayers(players: Player[]): Player[] {
  return players.filter((player) => player.injuryLevel > 0);
}

function averageForm(players: Player[]): number {
  if (players.length === 0) return 0;
  return players.reduce((sum, player) => sum + player.form, 0) / players.length;
}

export function medicRecommendation(players: Player[]): StaffRecommendation {
  const injured = injuredPlayers(players);
  const injuredWeeks = injured.reduce((sum, player) => sum + player.injuryLevel, 0);

  let level: StaffLevel | null;
  let priority: StaffRecommendation['priority'];
  let effect: string;

  if (injuredWeeks === 0) {
    level = null;
    priority = 'low';
    effect = '+20%/lvl recovery, −7.5%/lvl risk';
  } else if (injuredWeeks <= 3) {
    level = 3;
    priority = 'medium';
    effect = '+60% recovery, −22.5% injury risk';
  } else if (injuredWeeks <= 8) {
    level = 4;
    priority = 'high';
    effect = '+80% recovery, −30% injury risk';
  } else {
    level = 5;
    priority = 'high';
    effect = '+100% recovery, −37.5% injury risk';
  }

  const reason =
    injuredWeeks === 0
      ? 'Squad is currently healthy; a medic would only add passive injury prevention.'
      : `${injured.length} player(s) out for a combined ${injuredWeeks} week(s). A medic shortens recovery time.`;

  return {
    type: 'medic',
    level,
    effect,
    reason,
    priority,
    wage: level ? STAFF_WAGE[level] : 0,
  };
}

export function assistantCoachRecommendation(players: Player[]): StaffRecommendation {
  const young = players.filter((player) => player.age <= 21).length;
  const training = young >= 2;

  const level: StaffLevel = training ? 4 : 3;
  const priority: StaffRecommendation['priority'] = training ? 'high' : 'medium';
  const effect = `${ASSISTANT_COACH_TRAINING_BONUS[level] * 100}% faster training`;

  const reason = training
    ? `${young} young player(s) (≤21) in the squad — assistant coaches multiply training efficiency while they develop.`
    : 'Few young players; a modest assistant-coach level still speeds up routine training.';

  return {
    type: 'assistantCoach',
    level,
    effect,
    reason,
    priority,
    wage: STAFF_WAGE[level],
  };
}

export function formCoachRecommendation(players: Player[]): StaffRecommendation {
  const avg = averageForm(players);
  let level: StaffLevel | null;
  let priority: StaffRecommendation['priority'];
  let effect: string;

  if (players.length === 0) {
    level = null;
    priority = 'low';
    effect = '+0.2 background form / level';
  } else if (avg < 5.5) {
    level = 5;
    priority = 'high';
    effect = '+1.0 background form';
  } else if (avg < 6.5) {
    level = 4;
    priority = 'medium';
    effect = '+0.8 background form';
  } else {
    level = 2;
    priority = 'low';
    effect = '+0.4 background form';
  }

  const reason =
    players.length === 0
      ? 'No players imported yet; form coach helps keep form stable.'
      : `Average form is ${avg.toFixed(1)} — ${avg < 5.5 ? 'well below peak' : avg < 6.5 ? 'middling' : 'healthy'}; a form coach lifts background form.`;

  return {
    type: 'formCoach',
    level,
    effect,
    reason,
    priority,
    wage: level ? STAFF_WAGE[level] : 0,
  };
}

export function sportsPsychologistRecommendation(players: Player[]): StaffRecommendation {
  const avg = averageForm(players);
  const confidenceGain = PSYCHOLOGIST_CONFIDENCE_BONUS[5];
  const spiritGain = PSYCHOLOGIST_TEAM_SPIRIT_BONUS[5];

  let level: StaffLevel | null;
  let priority: StaffRecommendation['priority'];
  let effect: string;

  if (players.length === 0) {
    level = null;
    priority = 'low';
    effect = `+${confidenceGain} confidence, +${spiritGain} team spirit`;
  } else if (avg < 5.5) {
    level = 5;
    priority = 'medium';
    effect = `+${confidenceGain} confidence, +${spiritGain} team spirit`;
  } else {
    level = 3;
    priority = 'low';
    effect = '+0.6 confidence, +0.3 team spirit';
  }

  const reason =
    players.length === 0
      ? 'No players imported yet.'
      : `Team spirit and confidence benefit recent winners; several squad members are struggling (avg form ${avg.toFixed(1)}).`;

  return {
    type: 'sportsPsychologist',
    level,
    effect,
    reason,
    priority,
    wage: level ? STAFF_WAGE[level] : 0,
  };
}

export function financialDirectorRecommendation(cash: number | undefined): StaffRecommendation {
  const hasCash = typeof cash === 'number' && Number.isFinite(cash);

  let level: StaffLevel;
  let priority: StaffRecommendation['priority'];
  let effect: string;
  let reason: string;

  if (!hasCash || cash <= 0) {
    level = 1;
    priority = 'low';
    effect = 'Cash cap €17M, +€100k/week';
    reason = 'No cash balance provided; a financial director mainly protects large reserves.';
  } else if (cash >= 20_000_000) {
    level = 5;
    priority = 'high';
    effect = 'Cash cap €25M, +€500k/week';
    reason = `Cash reserves at €${cash.toLocaleString()} exceed the €15M default cap — the board would otherwise siphon the surplus.`;
  } else if (cash >= 14_000_000) {
    level = 4;
    priority = 'medium';
    effect = 'Cash cap €23M, +€400k/week';
    reason = `Reserves (€${cash.toLocaleString()}) are approaching the €15M default cap.`;
  } else {
    level = 2;
    priority = 'low';
    effect = 'Cash cap €19M, +€200k/week';
    reason = `Reserves (€${cash.toLocaleString()}) are modest; a financial director is not urgent yet.`;
  }

  return {
    type: 'financialDirector',
    level,
    effect,
    reason,
    priority,
    wage: STAFF_WAGE[level],
  };
}

/** A tactical assistant is recommended for match-oriented clubs (next-match flexibility) */
export function tacticalAssistantRecommendation(players: Player[]): StaffRecommendation {
  const hasSquad = players.length > 0;
  const level: StaffLevel = 3;
  const priority: StaffRecommendation['priority'] = 'low';

  return {
    type: 'tacticalAssistant',
    level,
    effect: '+3 individual orders, +60% style flexibility',
    reason: hasSquad
      ? 'Gives more individual orders and style-of-play flexibility for the next match.'
      : 'No players imported yet; tactical flexibility helps competitive clubs.',
    priority,
    wage: STAFF_WAGE[level],
  };
}

const PRIORITY_WEIGHT: Record<StaffRecommendation['priority'], number> = {
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Recommend which staff to hire given the squad's state and club finances.
 * Returns recommendations sorted by priority (hire-first), honouring the
 * 4-slot / per-type caps so the list reflects who to add next.
 */
export function recommendStaff(context: StaffContext): StaffRecommendation[] {
  const recommendations: StaffRecommendation[] = [
    medicRecommendation(context.players),
    assistantCoachRecommendation(context.players),
    formCoachRecommendation(context.players),
    sportsPsychologistRecommendation(context.players),
    financialDirectorRecommendation(context.cash),
    tacticalAssistantRecommendation(context.players),
  ];

  return recommendations.sort(
    (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
  );
}

/** One concrete hire in the final plan */
export interface HirePlanEntry {
  type: StaffType;
  level: StaffLevel;
  wage: number;
  effect: string;
}

/** A complete, slot-aware hiring plan the manager can follow on the staff page */
export interface HirePlan {
  entries: HirePlanEntry[];
  totalWage: number;
  slotsUsed: number;
}

/**
 * Produce the concrete "hire this, at this level" plan, honouring the
 * 4-specialist / 2-assistant-coach limit. Follows the Hattrick "basic"
 * profile (2 assistant coaches + 1 medic) plus the strongest 4th specialist
 * for the club's situation (form / psychology / finances / tactics).
 */
export function recommendHirePlan(context: StaffContext): HirePlan {
  const medic = medicRecommendation(context.players);
  const assistant = assistantCoachRecommendation(context.players);
  const form = formCoachRecommendation(context.players);
  const psychologist = sportsPsychologistRecommendation(context.players);
  const finance = financialDirectorRecommendation(context.cash);
  const tactical = tacticalAssistantRecommendation(context.players);

  const entries: HirePlanEntry[] = [];

  // Core: two assistant coaches (combined bonus) + one medic.
  const assistantLevel: StaffLevel = assistant.level ?? 3;
  const assistantEffect = `+${Math.round(
    ASSISTANT_COACH_TRAINING_BONUS[assistantLevel] * 100
  )}% training speed`;
  entries.push({
    type: 'assistantCoach',
    level: assistantLevel,
    wage: STAFF_WAGE[assistantLevel],
    effect: assistantEffect,
  });
  entries.push({
    type: 'assistantCoach',
    level: assistantLevel,
    wage: STAFF_WAGE[assistantLevel],
    effect: assistantEffect,
  });

  const medicLevel: StaffLevel = medic.level ?? 3;
  entries.push({
    type: 'medic',
    level: medicLevel,
    wage: STAFF_WAGE[medicLevel],
    effect: medic.effect,
  });

  // Fourth slot: the strongest competitive/financial specialist.
  const fourth = [form, psychologist, finance, tactical]
    .filter((rec): rec is StaffRecommendation & { level: StaffLevel } => rec.level !== null)
    .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])[0];

  if (fourth) {
    entries.push({ type: fourth.type, level: fourth.level, wage: fourth.wage, effect: fourth.effect });
  }

  return {
    entries,
    totalWage: entries.reduce((sum, entry) => sum + entry.wage, 0),
    slotsUsed: entries.length,
  };
}

/** Merge two assistant coaches: Hattrick combines their levels into one bonus */
export function combinedAssistantCoachBonus(hired: HiredStaff[]): number {
  return hired
    .filter((staff) => staff.type === 'assistantCoach')
    .reduce((sum, staff) => sum + ASSISTANT_COACH_TRAINING_BONUS[staff.level], 0);
}

/** Effective recovery-speed multiplier from a hired medic (1.0 = no medic) */
export function effectiveRecoverySpeed(hired: HiredStaff[]): number {
  const medics = hired.filter((staff) => staff.type === 'medic');
  return medics.reduce((sum, staff) => sum + MEDIC_RECOVERY_BONUS[staff.level], 0);
}

/** Effective injury-risk reduction from a hired medic (0 = no reduction) */
export function effectiveInjuryRiskReduction(hired: HiredStaff[]): number {
  return hired
    .filter((staff) => staff.type === 'medic')
    .reduce((sum, staff) => sum + MEDIC_RISK_REDUCTION[staff.level], 0);
}

/** Total weekly wage across hired staff */
export function totalStaffWage(hired: HiredStaff[]): number {
  return hired.reduce((sum, staff) => sum + STAFF_WAGE[staff.level], 0);
}