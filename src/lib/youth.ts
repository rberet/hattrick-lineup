import type { Specialty } from '@/types/hattrick';

export type YouthSkillKey =
  | 'keeper'
  | 'defending'
  | 'playmaking'
  | 'winger'
  | 'passing'
  | 'scoring'
  | 'setPieces';

export interface YouthSkillRange {
  current: number | null;
  max: number | null;
}

export interface YouthPlayer {
  id: string;
  name: string;
  nationality?: string;
  shirtNumber?: number;
  specialty: Specialty;
  injuryLevel: number;
  cards: number;
  age: number;
  ageDays: number;
  daysToPromotion: number;
  promotionAge?: number;
  promotionAgeDays?: number;
  skills: Record<YouthSkillKey, YouthSkillRange>;
  lastMatchDate?: string;
  lastMatchRating?: number;
  lastMatchPosition?: string;
}

export type YouthTrainingType =
  | 'goalkeeping'
  | 'defending'
  | 'playmaking'
  | 'winger'
  | 'passing'
  | 'scoring'
  | 'setPieces'
  | 'defendingPositions'
  | 'wingAttacks'
  | 'throughPasses'
  | 'shooting';

export interface YouthTrainingOption {
  id: YouthTrainingType;
  primarySkill: YouthSkillKey;
  /** Secondary skill trained if any (for combined/extended youth types) */
  secondarySkill?: YouthSkillKey;
  /** Relative training speed for primary skill */
  speed: number;
}

export const YOUTH_TRAINING_OPTIONS: YouthTrainingOption[] = [
  { id: 'goalkeeping', primarySkill: 'keeper', speed: 1.0 },
  { id: 'defending', primarySkill: 'defending', speed: 1.0 },
  { id: 'playmaking', primarySkill: 'playmaking', speed: 1.0 },
  { id: 'winger', primarySkill: 'winger', speed: 1.0 },
  { id: 'passing', primarySkill: 'passing', speed: 1.0 },
  { id: 'scoring', primarySkill: 'scoring', speed: 1.0 },
  { id: 'setPieces', primarySkill: 'setPieces', speed: 1.0 },
  { id: 'defendingPositions', primarySkill: 'defending', speed: 0.65 },
  { id: 'wingAttacks', primarySkill: 'winger', speed: 0.7 },
  { id: 'throughPasses', primarySkill: 'passing', speed: 0.7 },
  { id: 'shooting', primarySkill: 'scoring', secondarySkill: 'setPieces', speed: 0.65 },
];

export interface YouthProspectEvaluation {
  player: YouthPlayer;
  prospectScore: number;
  tier: 'star' | 'prospect' | 'support' | 'release';
  bestSkills: Array<{ skill: YouthSkillKey; current: number | null; max: number | null }>;
  openGaps: Array<{ skill: YouthSkillKey; gap: number }>;
  unrevealedCount: number;
  canPromoteNow: boolean;
  promotionDate: string;
}

export interface YouthTrainingRecommendation {
  primary: YouthTrainingType;
  secondary: YouthTrainingType;
  primarySkill: YouthSkillKey;
  secondarySkill: YouthSkillKey;
  score: number;
  targetProspects: YouthPlayer[];
  reason: string;
}

const YOUTH_SKILL_KEYS: YouthSkillKey[] = [
  'keeper',
  'defending',
  'playmaking',
  'winger',
  'passing',
  'scoring',
  'setPieces',
];

const SPECIALTY_MAP: Record<string, Specialty> = {
  technical: 'technical',
  tehničar: 'technical',
  tehnicar: 'technical',
  technisch: 'technical',
  technique: 'technical',
  técnico: 'technical',
  quick: 'quick',
  brz: 'quick',
  schnell: 'quick',
  rapide: 'quick',
  rápido: 'quick',
  powerful: 'powerful',
  snažan: 'powerful',
  snazan: 'powerful',
  moćan: 'powerful',
  durchsetzungsstark: 'powerful',
  puissant: 'powerful',
  potente: 'powerful',
  unpredictable: 'unpredictable',
  nepredvidiv: 'unpredictable',
  unberechenbar: 'unpredictable',
  imprévisible: 'unpredictable',
  imprevisible: 'unpredictable',
  head: 'head',
  glavonja: 'head',
  kopfballstark: 'head',
  'jeu de tête': 'head',
  cabeceador: 'head',
  resilient: 'regainer',
  regainer: 'regainer',
  otporan: 'regainer',
  support: 'support',
  podrška: 'support',
};

function parseYouthSpecialty(raw: string | undefined): Specialty {
  if (!raw) return 'none';
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized === '-' || normalized === 'none') return 'none';
  return SPECIALTY_MAP[normalized] ?? 'none';
}

function parseSkillNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^\/+/, '');
  if (!cleaned || cleaned === '?' || cleaned === '-') return null;
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseIntSafe(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const num = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(num) ? num : fallback;
}

function parseFloatSafe(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const num = Number.parseFloat(raw.trim().replace(',', '.'));
  return Number.isFinite(num) ? num : undefined;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parse a Hattrick Youth Academy CSV export (Bosnian/Croatian/Serbian or English
 * canonical 29-column order, where each of the 7 skills has a Current and /Max pair).
 */
export function parseYouthCSV(csvText: string): YouthPlayer[] {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const delimiter = headerLine.split(';').length > headerLine.split(',').length ? ';' : ',';
  const players: YouthPlayer[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    if (cols.length < 12) continue;

    const name = cols[2]?.trim();
    const id = cols[3]?.trim() || `youth-${i}`;
    if (!name) continue;

    const injuryRaw = cols[5]?.trim();
    const injuryLevel =
      !injuryRaw || injuryRaw === '-'
        ? -1
        : injuryRaw.toLowerCase().includes('bruised') || injuryRaw === '0'
          ? 0
          : parseIntSafe(injuryRaw.replace(/[^0-9-]/g, ''), -1);

    const skills: Record<YouthSkillKey, YouthSkillRange> = {
      keeper: { current: parseSkillNumber(cols[12]), max: parseSkillNumber(cols[13]) },
      defending: { current: parseSkillNumber(cols[14]), max: parseSkillNumber(cols[15]) },
      playmaking: { current: parseSkillNumber(cols[16]), max: parseSkillNumber(cols[17]) },
      winger: { current: parseSkillNumber(cols[18]), max: parseSkillNumber(cols[19]) },
      passing: { current: parseSkillNumber(cols[20]), max: parseSkillNumber(cols[21]) },
      scoring: { current: parseSkillNumber(cols[22]), max: parseSkillNumber(cols[23]) },
      setPieces: { current: parseSkillNumber(cols[24]), max: parseSkillNumber(cols[25]) },
    };

    players.push({
      id,
      name,
      nationality: cols[0] || undefined,
      shirtNumber: cols[1] ? parseIntSafe(cols[1]) : undefined,
      specialty: parseYouthSpecialty(cols[4]),
      injuryLevel,
      cards: parseIntSafe(cols[6], 0),
      age: parseIntSafe(cols[7], 16),
      ageDays: parseIntSafe(cols[8], 0),
      daysToPromotion: parseIntSafe(cols[9], 0),
      promotionAge: cols[10] ? parseIntSafe(cols[10]) : undefined,
      promotionAgeDays: cols[11] ? parseIntSafe(cols[11]) : undefined,
      skills,
      lastMatchDate: cols[26] || undefined,
      lastMatchRating: parseFloatSafe(cols[27]),
      lastMatchPosition: cols[28] || undefined,
    });
  }

  return players;
}

/** Format the estimated promotion date (YYYY-MM-DD) from today + daysToPromotion */
export function estimatePromotionDate(
  player: YouthPlayer,
  referenceDate: Date = new Date()
): string {
  const target = new Date(referenceDate.getTime());
  target.setDate(target.getDate() + Math.max(0, player.daysToPromotion));
  return target.toISOString().slice(0, 10);
}

/**
 * Evaluate a single youth player's prospect value (0–100) based on:
 * - Top known skill ceilings (max or current if max unknown)
 * - Specialty bonus (Quick, Technical, Head, Powerful, Unpredictable)
 * - Age at promotion (17.000 is gold standard; >17.50 loses market value rapidly)
 * - Remaining trainable potential before promotion
 */
export function evaluateYouthProspect(
  player: YouthPlayer,
  referenceDate: Date = new Date()
): YouthProspectEvaluation {
  const skillEntries = YOUTH_SKILL_KEYS.map((skill) => {
    const range = player.skills[skill];
    const effectiveCeiling = Math.max(range.max ?? 0, range.current ?? 0);
    return { skill, current: range.current, max: range.max, effectiveCeiling };
  });

  const sortedByPotential = [...skillEntries].sort((a, b) => b.effectiveCeiling - a.effectiveCeiling);
  const top3 = sortedByPotential.filter((s) => s.effectiveCeiling > 0).slice(0, 3);

  const openGaps = skillEntries
    .filter((s) => s.max !== null && (s.current === null ? s.max >= 5 : s.max > s.current))
    .map((s) => ({
      skill: s.skill,
      gap: s.current !== null ? (s.max! - s.current) : Math.max(1, s.max! - 3),
    }))
    .sort((a, b) => b.gap - a.gap);

  const unrevealedCount = skillEntries.filter(
    (s) => s.current === null && s.max === null
  ).length;

  // Potential score from top 3 known skills (a 7/7 + 6/6 + 5/5 youth is very strong)
  const primaryCeiling = top3[0]?.effectiveCeiling ?? 0;
  const secondaryCeiling = top3[1]?.effectiveCeiling ?? 0;
  const tertiaryCeiling = top3[2]?.effectiveCeiling ?? 0;
  const skillScore = Math.min(
    65,
    primaryCeiling * 5.2 + secondaryCeiling * 3.0 + tertiaryCeiling * 1.6
  );

  // Promotion age factor: 17y 0d is ideal (+20 pts), each extra year/days reduces value
  const promoAge = player.promotionAge ?? Math.max(17, player.age);
  const promoDays = player.promotionAgeDays ?? (player.daysToPromotion === 0 ? player.ageDays : 0);
  const totalPromoDaysOver17 = Math.max(0, (promoAge - 17) * 112 + promoDays);
  const ageScore = Math.max(0, 20 - totalPromoDaysOver17 * 0.25);

  // Specialty bonus (+10 for match-impacting specialties)
  const specialtyScore = player.specialty !== 'none' ? 10 : 0;

  // Match stars signal (+5 max if we have no revealed skills yet)
  const starScore = Math.min(5, (player.lastMatchRating ?? 0) * 1.0);

  const prospectScore = Math.round(
    Math.min(100, Math.max(0, skillScore + ageScore + specialtyScore + starScore))
  );

  let tier: YouthProspectEvaluation['tier'] = 'release';
  if (prospectScore >= 70 || primaryCeiling >= 7) tier = 'star';
  else if (prospectScore >= 52 || primaryCeiling >= 6) tier = 'prospect';
  else if (prospectScore >= 35 || primaryCeiling >= 5) tier = 'support';

  return {
    player,
    prospectScore,
    tier,
    bestSkills: top3.map(({ skill, current, max }) => ({ skill, current, max })),
    openGaps,
    unrevealedCount,
    canPromoteNow: player.daysToPromotion <= 0 && player.age >= 17,
    promotionDate: estimatePromotionDate(player, referenceDate),
  };
}

/**
 * Recommend the optimal Primary + Secondary Youth Academy training pair.
 * Follows Hattrick Youth rules:
 * - Focuses on highest-value prospects who are not yet maxed out.
 * - Secondary training MUST be a different skill from Primary training (same-skill
 *   secondary gives heavily reduced/duplicate efficiency in Hattrick Youth).
 */
export function recommendYouthTraining(
  players: YouthPlayer[],
  referenceDate: Date = new Date()
): YouthTrainingRecommendation | null {
  if (players.length === 0) return null;

  const evaluations = players
    .map((p) => evaluateYouthProspect(p, referenceDate))
    .sort((a, b) => b.prospectScore - a.prospectScore);

  // Focus on top 4 prospects (or all if fewer)
  const focusGroup = evaluations.slice(0, Math.min(4, evaluations.length));

  const skillDemand: Record<YouthSkillKey, { score: number; beneficiaries: YouthPlayer[] }> = {
    keeper: { score: 0, beneficiaries: [] },
    defending: { score: 0, beneficiaries: [] },
    playmaking: { score: 0, beneficiaries: [] },
    winger: { score: 0, beneficiaries: [] },
    passing: { score: 0, beneficiaries: [] },
    scoring: { score: 0, beneficiaries: [] },
    setPieces: { score: 0, beneficiaries: [] },
  };

  for (const ev of focusGroup) {
    const weight = Math.max(0.25, ev.prospectScore / 100);
    // Prioritize players who still have days before 17.000 promotion or are top stars
    const urgency = ev.player.daysToPromotion > 0 ? 1.25 : 0.85;

    for (const skill of YOUTH_SKILL_KEYS) {
      const range = ev.player.skills[skill];
      let demand = 0;

      if (range.max !== null && range.current !== null && range.max > range.current) {
        // Known open trainable gap
        demand = (range.max - range.current) * (range.max >= 6 ? 1.5 : 1.0);
      } else if (range.max !== null && range.current === null && range.max >= 5) {
        // Known high ceiling, current level unrevealed — high priority to train & reveal
        demand = (range.max - 3) * 1.3;
      } else if (range.current !== null && range.max === null && range.current >= 4) {
        // Known decent current, ceiling unrevealed — good secondary target to reveal max
        demand = 1.6;
      }

      if (demand > 0) {
        skillDemand[skill].score += demand * weight * urgency;
        skillDemand[skill].beneficiaries.push(ev.player);
      }
    }
  }

  const rankedSkills = [...YOUTH_SKILL_KEYS].sort(
    (a, b) => skillDemand[b].score - skillDemand[a].score
  );

  const primarySkill = rankedSkills[0];
  const secondarySkill = rankedSkills.find((s) => s !== primarySkill) ?? 'passing';

  const skillToTraining: Record<YouthSkillKey, YouthTrainingType> = {
    keeper: 'goalkeeping',
    defending: 'defending',
    playmaking: 'playmaking',
    winger: 'winger',
    passing: 'passing',
    scoring: 'scoring',
    setPieces: 'setPieces',
  };

  const targetMap = new Map<string, YouthPlayer>();
  for (const p of [
    ...skillDemand[primarySkill].beneficiaries,
    ...skillDemand[secondarySkill].beneficiaries,
  ]) {
    targetMap.set(p.id, p);
  }

  return {
    primary: skillToTraining[primarySkill],
    secondary: skillToTraining[secondarySkill],
    primarySkill,
    secondarySkill,
    score: Math.round((skillDemand[primarySkill].score + skillDemand[secondarySkill].score) * 10) / 10,
    targetProspects: Array.from(targetMap.values()),
    reason: `Prioritizes open potential gaps across top ${focusGroup.length} youth prospect(s).`,
  };
}
