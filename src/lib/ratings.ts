import {
  Player,
  Position,
  PlayerOrder,
  LineupPlayer,
  TeamRatings,
  TacticType,
  PlayStyle,
  Formation,
} from '@/types/hattrick';
import { getValidOrdersForPosition } from '@/lib/formations';

// Contribution weights for each position/order combination.
// Percentages of the relevant skill contributed to each sector, based on the
// official Hattrick wiki position pages (Inner_midfielder, Normal_central_defender,
// Wing_back, Goalkeeper, Midfield). Attack coefficients are skill-tagged because
// each sector draws from a different skill (winger / passing / scoring).
interface AttackCoeffs {
  winger?: number;
  passing?: number;
  scoring?: number;
}

interface PositionContribution {
  midfield: number; // playmaking
  rightDefense: number; // defending
  centralDefense: number; // defending
  leftDefense: number; // defending
  rightAttack: AttackCoeffs;
  centralAttack: AttackCoeffs;
  leftAttack: AttackCoeffs;
}

type ContributionMatrix = {
  [K in Position]: {
    [O in PlayerOrder]?: PositionContribution;
  };
};

const NO_ATTACK: AttackCoeffs = {};

const CONTRIBUTION_MATRIX: ContributionMatrix = {
  keeper: {
    // Wiki Goalkeeper: goalkeeping → 87% central defence, 61% side defence (split)
    normal: { midfield: 0, rightDefense: 0.305, centralDefense: 0.87, leftDefense: 0.305, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
  },
  rightBack: {
    normal: { midfield: 0.167, rightDefense: 0.919, centralDefense: 0.38, leftDefense: 0, rightAttack: { winger: 0.59 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.2, rightDefense: 0.74, centralDefense: 0.35, leftDefense: 0, rightAttack: { winger: 0.69 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    defensive: { midfield: 0.1, rightDefense: 1.0, centralDefense: 0.43, leftDefense: 0, rightAttack: { winger: 0.45 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    towardsMiddle: { midfield: 0.2, rightDefense: 0.75, centralDefense: 0.683, leftDefense: 0, rightAttack: { winger: 0.35 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
  },
  leftBack: {
    normal: { midfield: 0.167, rightDefense: 0, centralDefense: 0.38, leftDefense: 0.919, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.59 } },
    offensive: { midfield: 0.2, rightDefense: 0, centralDefense: 0.35, leftDefense: 0.74, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.69 } },
    defensive: { midfield: 0.1, rightDefense: 0, centralDefense: 0.43, leftDefense: 1.0, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.45 } },
    towardsMiddle: { midfield: 0.2, rightDefense: 0, centralDefense: 0.683, leftDefense: 0.75, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.35 } },
  },
  rightCentralDefender: {
    normal: { midfield: 0.236, rightDefense: 0.516, centralDefense: 1.0, leftDefense: 0.08, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.398, rightDefense: 0.378, centralDefense: 0.725, leftDefense: 0.06, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    towardsWing: { midfield: 0.165, rightDefense: 0.81, centralDefense: 0.67, leftDefense: 0.05, rightAttack: { winger: 0.246 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
  },
  centralDefender: {
    normal: { midfield: 0.236, rightDefense: 0.258, centralDefense: 1.0, leftDefense: 0.258, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.398, rightDefense: 0.189, centralDefense: 0.725, leftDefense: 0.189, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
  },
  leftCentralDefender: {
    normal: { midfield: 0.236, rightDefense: 0.08, centralDefense: 1.0, leftDefense: 0.516, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.398, rightDefense: 0.06, centralDefense: 0.725, leftDefense: 0.378, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    towardsWing: { midfield: 0.165, rightDefense: 0.05, centralDefense: 0.67, leftDefense: 0.81, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.246 } },
  },
  rightWinger: {
    normal: { midfield: 0.45, rightDefense: 0.13, centralDefense: 0, leftDefense: 0, rightAttack: { winger: 0.62, passing: 0.25 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.3, rightDefense: 0.06, centralDefense: 0, leftDefense: 0, rightAttack: { winger: 0.75, passing: 0.3 }, centralAttack: { passing: 0.05 }, leftAttack: NO_ATTACK },
    defensive: { midfield: 0.3, rightDefense: 0.35, centralDefense: 0.01, leftDefense: 0, rightAttack: { winger: 0.45, passing: 0.2 }, centralAttack: NO_ATTACK, leftAttack: NO_ATTACK },
    towardsMiddle: { midfield: 0.55, rightDefense: 0.2, centralDefense: 0.02, leftDefense: 0, rightAttack: { winger: 0.4, passing: 0.2 }, centralAttack: { passing: 0.25 }, leftAttack: NO_ATTACK },
  },
  leftWinger: {
    normal: { midfield: 0.45, rightDefense: 0, centralDefense: 0, leftDefense: 0.13, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.62, passing: 0.25 } },
    offensive: { midfield: 0.3, rightDefense: 0, centralDefense: 0, leftDefense: 0.06, rightAttack: NO_ATTACK, centralAttack: { passing: 0.05 }, leftAttack: { winger: 0.75, passing: 0.3 } },
    defensive: { midfield: 0.3, rightDefense: 0, centralDefense: 0.01, leftDefense: 0.35, rightAttack: NO_ATTACK, centralAttack: NO_ATTACK, leftAttack: { winger: 0.45, passing: 0.2 } },
    towardsMiddle: { midfield: 0.55, rightDefense: 0, centralDefense: 0.02, leftDefense: 0.2, rightAttack: NO_ATTACK, centralAttack: { passing: 0.25 }, leftAttack: { winger: 0.4, passing: 0.2 } },
  },
  rightInnerMidfield: {
    normal: { midfield: 1.0, rightDefense: 0.189, centralDefense: 0.4, leftDefense: 0.02, rightAttack: { passing: 0.26 }, centralAttack: { passing: 0.325, scoring: 0.22 }, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.944, rightDefense: 0.102, centralDefense: 0.16, leftDefense: 0.01, rightAttack: { passing: 0.36 }, centralAttack: { passing: 0.483, scoring: 0.31 }, leftAttack: NO_ATTACK },
    defensive: { midfield: 0.944, rightDefense: 0.27, centralDefense: 0.594, leftDefense: 0.04, rightAttack: { passing: 0.14 }, centralAttack: { passing: 0.18, scoring: 0.13 }, leftAttack: NO_ATTACK },
    towardsWing: { midfield: 0.881, rightDefense: 0.24, centralDefense: 0.348, leftDefense: 0.01, rightAttack: { passing: 0.271, winger: 0.59 }, centralAttack: { passing: 0.227 }, leftAttack: NO_ATTACK },
  },
  innerMidfield: {
    normal: { midfield: 1.0, rightDefense: 0.095, centralDefense: 0.4, leftDefense: 0.095, rightAttack: { passing: 0.13 }, centralAttack: { passing: 0.325, scoring: 0.22 }, leftAttack: { passing: 0.13 } },
    offensive: { midfield: 0.944, rightDefense: 0.051, centralDefense: 0.16, leftDefense: 0.051, rightAttack: { passing: 0.065 }, centralAttack: { passing: 0.483, scoring: 0.31 }, leftAttack: { passing: 0.065 } },
    defensive: { midfield: 0.944, rightDefense: 0.135, centralDefense: 0.594, leftDefense: 0.135, rightAttack: { passing: 0.07 }, centralAttack: { passing: 0.18, scoring: 0.13 }, leftAttack: { passing: 0.07 } },
  },
  leftInnerMidfield: {
    normal: { midfield: 1.0, rightDefense: 0.02, centralDefense: 0.4, leftDefense: 0.189, rightAttack: NO_ATTACK, centralAttack: { passing: 0.325, scoring: 0.22 }, leftAttack: { passing: 0.26 } },
    offensive: { midfield: 0.944, rightDefense: 0.01, centralDefense: 0.16, leftDefense: 0.102, rightAttack: NO_ATTACK, centralAttack: { passing: 0.483, scoring: 0.31 }, leftAttack: { passing: 0.36 } },
    defensive: { midfield: 0.944, rightDefense: 0.04, centralDefense: 0.594, leftDefense: 0.27, rightAttack: NO_ATTACK, centralAttack: { passing: 0.18, scoring: 0.13 }, leftAttack: { passing: 0.14 } },
    towardsWing: { midfield: 0.881, rightDefense: 0.01, centralDefense: 0.348, leftDefense: 0.24, rightAttack: NO_ATTACK, centralAttack: { passing: 0.227 }, leftAttack: { passing: 0.271, winger: 0.59 } },
  },
  rightForward: {
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.2, passing: 0.15 }, centralAttack: { scoring: 0.65, passing: 0.35 }, leftAttack: NO_ATTACK },
    defensive: { midfield: 0.406, rightDefense: 0.02, centralDefense: 0.02, leftDefense: 0, rightAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 }, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: NO_ATTACK },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.45, winger: 0.3 }, centralAttack: { scoring: 0.3, passing: 0.2 }, leftAttack: NO_ATTACK },
  },
  centralForward: {
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.1, passing: 0.1 }, centralAttack: { scoring: 0.65, passing: 0.35 }, leftAttack: { scoring: 0.1, passing: 0.1 } },
    defensive: { midfield: 0.406, rightDefense: 0.01, centralDefense: 0.02, leftDefense: 0.01, rightAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 }, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 } },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.22, winger: 0.15 }, centralAttack: { scoring: 0.27, passing: 0.2 }, leftAttack: { scoring: 0.22, winger: 0.15 } },
  },
  leftForward: {
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: NO_ATTACK, centralAttack: { scoring: 0.65, passing: 0.35 }, leftAttack: { scoring: 0.2, passing: 0.15 } },
    defensive: { midfield: 0.406, rightDefense: 0, centralDefense: 0.02, leftDefense: 0.02, rightAttack: NO_ATTACK, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 } },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: NO_ATTACK, centralAttack: { scoring: 0.3, passing: 0.2 }, leftAttack: { scoring: 0.45, winger: 0.3 } },
  },
};

// Map Position and Order to imported rating keys
export function getImportedRatingKey(position: Position, order: PlayerOrder = 'normal'): string | null {
  // Keeper
  if (position === 'keeper') return 'GK';

  // Central Defenders
  if (['rightCentralDefender', 'centralDefender', 'leftCentralDefender'].includes(position)) {
    if (order === 'offensive') return 'CD_O';
    if (order === 'towardsWing') return 'CD_TW';
    return 'CD';
  }

  // Wing Backs
  if (['rightBack', 'leftBack'].includes(position)) {
    if (order === 'offensive') return 'WB_O';
    if (order === 'defensive') return 'WB_D';
    if (order === 'towardsMiddle') return 'WB_TM';
    return 'WB';
  }

  // Inner Midfielders
  if (['rightInnerMidfield', 'innerMidfield', 'leftInnerMidfield'].includes(position)) {
    if (order === 'offensive') return 'IM_O';
    if (order === 'defensive') return 'IM_D';
    if (order === 'towardsWing') return 'IM_TW';
    return 'IM';
  }

  // Wingers
  if (['rightWinger', 'leftWinger'].includes(position)) {
    if (order === 'offensive') return 'W_O';
    if (order === 'defensive') return 'W_D';
    if (order === 'towardsMiddle') return 'W_TM';
    return 'W';
  }

  // Forwards
  if (['rightForward', 'centralForward', 'leftForward'].includes(position)) {
    if (order === 'defensive') return 'FW_D';
    if (order === 'towardsWing') return 'FW_TW';
    return 'FW';
  }

  return null;
}

// Share of maximum capability retained at each form level (1-8), per the
// official Hattrick wiki: https://wiki.hattrick.org/index.php?title=Form
// (disastrous=1 … excellent=8)
const FORM_FACTOR_BY_LEVEL = [0, 0.33, 0.46, 0.6, 0.72, 0.82, 0.9, 0.96, 1.0];

// Share of performance retained at each stamina level (1-8), per the official
// Hattrick wiki: https://wiki.hattrick.org/index.php?title=Stamina
const STAMINA_FACTOR_BY_LEVEL = [0, 0.35, 0.44, 0.53, 0.63, 0.72, 0.81, 0.91, 1.0];

function factorFromTable(table: number[], level: number): number {
  const clamped = Math.min(8, Math.max(1, level));
  const lower = Math.floor(clamped);
  const upper = Math.min(8, lower + 1);
  return table[lower] + (table[upper] - table[lower]) * (clamped - lower);
}

// Calculate effective skill based on form, stamina, loyalty and mother club
// bonus. Loyalty adds up to +1 skill level and the mother club bonus +0.5
// (both excluded for stamina, per the wiki Loyalty page).
export function calculateEffectiveSkill(
  baseSkill: number,
  form: number,
  stamina: number,
  loyalty: number = 0,
  motherClubBonus: boolean = false
): number {
  const formMultiplier = factorFromTable(FORM_FACTOR_BY_LEVEL, form);
  const staminaFactor = factorFromTable(STAMINA_FACTOR_BY_LEVEL, stamina);
  const loyaltyBonus = Math.min(1, loyalty / 20);
  const mcBonus = motherClubBonus ? 0.5 : 0;

  return (baseSkill + loyaltyBonus + mcBonus) * formMultiplier * staminaFactor;
}

// Get primary skill for a position
export function getPrimarySkillForPosition(position: Position): keyof Player['skills'] {
  switch (position) {
    case 'keeper':
      return 'keeper';
    case 'rightBack':
    case 'leftBack':
      return 'defending';
    case 'rightCentralDefender':
    case 'centralDefender':
    case 'leftCentralDefender':
      return 'defending';
    case 'rightWinger':
    case 'leftWinger':
      return 'winger';
    case 'rightInnerMidfield':
    case 'innerMidfield':
    case 'leftInnerMidfield':
      return 'playmaking';
    case 'rightForward':
    case 'centralForward':
    case 'leftForward':
      return 'scoring';
  }
}

// Numeric sector contributions of one player at a position/order
export interface SectorContribution {
  midfield: number;
  rightDefense: number;
  centralDefense: number;
  leftDefense: number;
  rightAttack: number;
  centralAttack: number;
  leftAttack: number;
}

const EMPTY_CONTRIBUTION: SectorContribution = {
  midfield: 0,
  rightDefense: 0,
  centralDefense: 0,
  leftDefense: 0,
  rightAttack: 0,
  centralAttack: 0,
  leftAttack: 0,
};

// Calculate player's contribution at a specific position
export function calculatePlayerContribution(
  player: Player,
  position: Position,
  order: PlayerOrder = 'normal'
): SectorContribution {
  const contribution = CONTRIBUTION_MATRIX[position]?.[order] || CONTRIBUTION_MATRIX[position]?.['normal'];

  if (!contribution) {
    return { ...EMPTY_CONTRIBUTION };
  }

  // Effective skills; stamina itself gets no loyalty/mother-club bonus (wiki)
  const withBonus = (skill: number) =>
    calculateEffectiveSkill(skill, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus);
  const effectiveSkills = {
    keeper: calculateEffectiveSkill(player.skills.keeper, player.form, player.skills.stamina),
    defending: withBonus(player.skills.defending),
    playmaking: withBonus(player.skills.playmaking),
    winger: withBonus(player.skills.winger),
    passing: withBonus(player.skills.passing),
    scoring: withBonus(player.skills.scoring),
  };

  const attackValue = (coeffs: AttackCoeffs) =>
    (coeffs.winger ?? 0) * effectiveSkills.winger +
    (coeffs.passing ?? 0) * effectiveSkills.passing +
    (coeffs.scoring ?? 0) * effectiveSkills.scoring;

  return {
    midfield: contribution.midfield * effectiveSkills.playmaking,
    rightDefense: contribution.rightDefense * effectiveSkills.defending,
    centralDefense: contribution.centralDefense * effectiveSkills.defending,
    leftDefense: contribution.leftDefense * effectiveSkills.defending,
    rightAttack: attackValue(contribution.rightAttack),
    centralAttack: attackValue(contribution.centralAttack),
    leftAttack: attackValue(contribution.leftAttack),
  };
}

// Calculate team ratings from lineup
export function calculateTeamRatings(
  players: Player[],
  lineup: LineupPlayer[]
): TeamRatings {
  const ratings: TeamRatings = {
    midfield: 0,
    rightDefense: 0,
    centralDefense: 0,
    leftDefense: 0,
    rightAttack: 0,
    centralAttack: 0,
    leftAttack: 0,
  };

  for (const lineupPlayer of lineup) {
    const player = players.find((p) => p.id === lineupPlayer.playerId);
    if (!player) continue;

    // Skip injured or suspended players
    if (player.injuryLevel > 0 || player.cards >= 2) continue;

    const contribution = calculatePlayerContribution(player, lineupPlayer.position, lineupPlayer.order);

    ratings.midfield += contribution.midfield;
    ratings.rightDefense += contribution.rightDefense;
    ratings.centralDefense += contribution.centralDefense;
    ratings.leftDefense += contribution.leftDefense;
    ratings.rightAttack += contribution.rightAttack;
    ratings.centralAttack += contribution.centralAttack;
    ratings.leftAttack += contribution.leftAttack;
  }

  // Overcrowding penalties reduce midfield (wiki Midfield page):
  // 2 CD −3.6% / 3 CD −10%; 2 IM −6.5% / 3 IM −17.5%; 2 FW −5.5% / 3 FW −13.5%
  const countPositions = (predicate: (position: Position) => boolean) =>
    lineup.filter((lineupPlayer) => predicate(lineupPlayer.position)).length;
  const cdCount = countPositions(
    (p) => p === 'rightCentralDefender' || p === 'centralDefender' || p === 'leftCentralDefender'
  );
  const imCount = countPositions(
    (p) => p === 'rightInnerMidfield' || p === 'innerMidfield' || p === 'leftInnerMidfield'
  );
  const fwCount = countPositions(
    (p) => p === 'rightForward' || p === 'centralForward' || p === 'leftForward'
  );
  const overcrowding =
    (cdCount >= 3 ? 0.1 : cdCount === 2 ? 0.036 : 0) +
    (imCount >= 3 ? 0.175 : imCount === 2 ? 0.065 : 0) +
    (fwCount >= 3 ? 0.135 : fwCount === 2 ? 0.055 : 0);
  ratings.midfield *= Math.max(0, 1 - overcrowding);

  // Convert raw contribution sums to Hattrick's display scale
  // (4 sub-levels per rating level), so ratings match the 0-20 word scale
  // used in-game and by the match predictor's opponent inputs.
  for (const key of Object.keys(ratings) as Array<keyof TeamRatings>) {
    ratings[key] /= 4;
  }

  return ratings;
}

export interface RatingContext {
  tacticType?: TacticType;
  playStyle?: PlayStyle;
}

export interface SuitabilityBreakdown {
  baseRating: number;
  tacticBonus: number;
  playStyleBonus: number;
  total: number;
}

export interface FormationRecommendation {
  formation: Formation;
  lineup: LineupPlayer[];
  totalScore: number;
  averageScore: number;
  filledSlots: number;
}

type SkillWeights = Partial<Record<keyof Player['skills'], number>>;

// Skill weights used to score a player at a position when no imported
// position rating is available. Derived from the wiki contribution matrix
// (sector coefficients grouped by skill and normalized).
function getPositionSkillWeights(position: Position, order: PlayerOrder): SkillWeights {
  if (position === 'keeper') return { keeper: 1 };

  if (position === 'rightBack' || position === 'leftBack') {
    if (order === 'offensive') return { defending: 0.55, winger: 0.35, playmaking: 0.1 };
    if (order === 'defensive') return { defending: 0.72, winger: 0.23, playmaking: 0.05 };
    if (order === 'towardsMiddle') return { defending: 0.72, winger: 0.18, playmaking: 0.1 };
    return { defending: 0.63, winger: 0.29, playmaking: 0.08 };
  }

  if (
    position === 'rightCentralDefender' ||
    position === 'centralDefender' ||
    position === 'leftCentralDefender'
  ) {
    if (order === 'offensive') return { defending: 0.73, playmaking: 0.27 };
    if (order === 'towardsWing') return { defending: 0.79, winger: 0.12, playmaking: 0.09 };
    return { defending: 0.85, playmaking: 0.15 };
  }

  if (position.includes('Winger')) {
    if (order === 'offensive') return { winger: 0.55, passing: 0.2, playmaking: 0.2, defending: 0.05 };
    if (order === 'defensive') return { winger: 0.35, defending: 0.27, playmaking: 0.23, passing: 0.15 };
    if (order === 'towardsMiddle') return { winger: 0.28, playmaking: 0.34, passing: 0.28, defending: 0.1 };
    return { winger: 0.45, playmaking: 0.3, passing: 0.17, defending: 0.08 };
  }

  if (position.includes('InnerMidfield') || position === 'innerMidfield') {
    if (order === 'offensive') return { playmaking: 0.43, passing: 0.35, scoring: 0.17, defending: 0.05 };
    if (order === 'defensive') return { playmaking: 0.48, defending: 0.32, passing: 0.15, scoring: 0.05 };
    if (order === 'towardsWing') return { playmaking: 0.4, winger: 0.27, passing: 0.23, defending: 0.1 };
    return { playmaking: 0.42, passing: 0.25, defending: 0.24, scoring: 0.09 };
  }

  if (order === 'defensive') return { passing: 0.4, scoring: 0.3, playmaking: 0.25, winger: 0.05 };
  if (order === 'towardsWing') return { scoring: 0.5, winger: 0.25, passing: 0.15, playmaking: 0.1 };
  return { scoring: 0.55, passing: 0.25, playmaking: 0.2 };
}

function getEffectiveSkills(player: Player): Player['skills'] {
  // Loyalty and mother club bonus apply to all skills except stamina (wiki)
  return Object.fromEntries(
    Object.entries(player.skills).map(([skill, value]) => [
      skill,
      skill === 'stamina'
        ? calculateEffectiveSkill(value, player.form, player.skills.stamina)
        : calculateEffectiveSkill(
            value,
            player.form,
            player.skills.stamina,
            player.loyalty,
            player.motherClubBonus
          ),
    ])
  ) as unknown as Player['skills'];
}

function calculateBasePositionRating(player: Player, position: Position, order: PlayerOrder): number {
  const importedKey = getImportedRatingKey(position, order);
  const importedRating = importedKey ? player.positionRatings?.[importedKey] : undefined;
  if (importedRating !== undefined) return importedRating;

  const effectiveSkills = getEffectiveSkills(player);
  const weights = getPositionSkillWeights(position, order);

  return Object.entries(weights).reduce(
    (total, [skill, weight]) => total + effectiveSkills[skill as keyof Player['skills']] * weight,
    0
  );
}

function calculateTacticBonus(
  player: Player,
  position: Position,
  order: PlayerOrder,
  tacticType: TacticType
): number {
  const skills = getEffectiveSkills(player);
  const isCentral = [
    'rightCentralDefender',
    'centralDefender',
    'leftCentralDefender',
    'rightInnerMidfield',
    'innerMidfield',
    'leftInnerMidfield',
    'centralForward',
  ].includes(position);
  const isWide = position.includes('Winger') || position.includes('Back');
  const isMidfielderOrForward = position.includes('Midfield') || position === 'innerMidfield' || position.includes('Forward');

  // Tactic effects follow the wiki Tactics/Specialty pages: pressing is driven
  // by defending + stamina (Powerful counts double), counter attacks by quick
  // players and passing, play creatively by passing + experience (Unpredictable
  // counts ~double), long shots by scoring ~3x set pieces.
  switch (tacticType) {
    case 'pressing':
      return skills.stamina * 0.07 + skills.defending * 0.03 + (player.specialty === 'powerful' ? 0.35 : 0);
    case 'counterAttacks':
      return skills.defending * 0.04 + skills.passing * 0.07 + player.experience * 0.025 + (player.specialty === 'quick' ? 0.35 : 0) + (order === 'defensive' ? 0.15 : 0);
    case 'attackInTheMiddle':
      return skills.passing * 0.06 + skills.playmaking * 0.04 + (isCentral ? 0.25 : 0) + (order === 'towardsMiddle' ? 0.15 : 0);
    case 'attackOnWings':
      return skills.winger * 0.07 + skills.passing * 0.05 + (isWide ? 0.25 : 0) + (order === 'towardsWing' ? 0.15 : 0);
    case 'playCreatively':
      return skills.passing * 0.05 + player.experience * 0.025 + (player.specialty === 'unpredictable' ? 0.45 : player.specialty !== 'none' ? 0.25 : 0);
    case 'longShots':
      return skills.scoring * 0.075 + skills.setPieces * 0.025 + (isMidfielderOrForward ? 0.15 : 0);
    case 'normal':
      return 0;
  }
}

function calculatePlayStyleBonus(player: Player, order: PlayerOrder, playStyle: PlayStyle): number {
  const skills = getEffectiveSkills(player);

  if (playStyle === 'defensive') {
    return skills.defending * 0.04 + skills.stamina * 0.02 + (order === 'defensive' ? 0.15 : 0) - (order === 'offensive' ? 0.1 : 0);
  }

  if (playStyle === 'offensive') {
    return (
      skills.scoring * 0.03 +
      skills.passing * 0.025 +
      skills.winger * 0.025 +
      (order === 'offensive' ? 0.15 : 0) -
      (order === 'defensive' ? 0.1 : 0)
    );
  }

  return 0;
}

export function getPlayerSuitabilityBreakdown(
  player: Player,
  position: Position,
  order: PlayerOrder = 'normal',
  context: RatingContext = {}
): SuitabilityBreakdown {
  const tacticType = context.tacticType ?? 'normal';
  const playStyle = context.playStyle ?? 'neutral';
  const baseRating = calculateBasePositionRating(player, position, order);
  const tacticBonus = calculateTacticBonus(player, position, order, tacticType);
  const playStyleBonus = calculatePlayStyleBonus(player, order, playStyle);

  return {
    baseRating,
    tacticBonus,
    playStyleBonus,
    total: Math.max(0, baseRating + tacticBonus + playStyleBonus),
  };
}

// The displayed rating is the exact score used by Auto-Optimize.
export function calculatePlayerRating(
  player: Player,
  position: Position,
  order: PlayerOrder = 'normal',
  context: RatingContext = {}
): number {
  return getPlayerSuitabilityBreakdown(player, position, order, context).total;
}

// Get rating color based on value (Hattrick skill scale 0-20)
export function getRatingColor(rating: number): string {
  if (rating >= 15) return 'text-purple-700 dark:text-purple-300';
  if (rating >= 12) return 'text-indigo-700 dark:text-indigo-300';
  if (rating >= 9) return 'text-blue-700 dark:text-blue-300';
  if (rating >= 7) return 'text-emerald-700 dark:text-emerald-300';
  if (rating >= 5) return 'text-amber-700 dark:text-amber-300';
  if (rating >= 3) return 'text-orange-700 dark:text-orange-300';
  return 'text-rose-700 dark:text-rose-300';
}

// Minimal translation shape needed for localized skill level names
export interface SkillLevelDict {
  skillLevelNames?: Record<string, string>;
  skillSubLevels?: { veryHigh?: string; high?: string; low?: string };
}

// Get skill level name
export function getSkillLevelName(level: number, t?: SkillLevelDict): string {
  const baseLevel = Math.floor(level);
  const subLevel = level - baseLevel;
  
  if (t?.skillLevelNames) {
    const name = t.skillLevelNames[baseLevel] || t.skillLevelNames.unknown || 'unknown';
    if (subLevel >= 0.75) return `${t.skillSubLevels?.veryHigh || 'very high'} ${name}`;
    if (subLevel >= 0.5) return `${t.skillSubLevels?.high || 'high'} ${name}`;
    if (subLevel >= 0.25) return `${t.skillSubLevels?.low || 'low'} ${name}`;
    return name;
  }

  const names: Record<number, string> = {
    0: 'non-existent',
    1: 'disastrous',
    2: 'wretched',
    3: 'poor',
    4: 'weak',
    5: 'inadequate',
    6: 'passable',
    7: 'solid',
    8: 'excellent',
    9: 'formidable',
    10: 'outstanding',
    11: 'brilliant',
    12: 'magnificent',
    13: 'world class',
    14: 'supernatural',
    15: 'titanic',
    16: 'extra-terrestrial',
    17: 'mythical',
    18: 'magical',
    19: 'utopian',
    20: 'divine',
  };
  
  const name = names[baseLevel] || 'unknown';
  
  if (subLevel >= 0.75) return `very high ${name}`;
  if (subLevel >= 0.5) return `high ${name}`;
  if (subLevel >= 0.25) return `low ${name}`;
  return name;
}

// Calculate a single suitability score for a player at a position
export function getPlayerSuitabilityScore(
  player: Player,
  position: Position,
  order: PlayerOrder = 'normal',
  context: RatingContext = {}
): number {
  return getPlayerSuitabilityBreakdown(player, position, order, context).total;
}

export function getBestOrderForPosition(
  player: Player,
  position: Position,
  context: RatingContext = {}
): { order: PlayerOrder; score: number } {
  let bestOrder: PlayerOrder = 'normal';
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const order of getValidOrdersForPosition(position) as PlayerOrder[]) {
    const score = getPlayerSuitabilityScore(player, position, order, context);
    if (score > bestScore) {
      bestScore = score;
      bestOrder = order;
    }
  }

  return { order: bestOrder, score: bestScore };
}

// Find the globally best assignment for all slots in a formation.
export function optimizeLineup(
  players: Player[],
  formationSlots: { position: Position }[],
  context: RatingContext = {}
): LineupPlayer[] {
  const availablePlayers = players.filter((p) => p.injuryLevel <= 0 && p.cards < 2);
  if (availablePlayers.length === 0 || formationSlots.length === 0) return [];

  // DP state space is O(n * 2^slots); guard against exponential blowup
  if (formationSlots.length > 20) {
    console.warn(
      `[hattrick-lineup] Formation has ${formationSlots.length} slots; ` +
      'optimizer is limited to 20. Falling back to greedy assignment.'
    );
    return optimizeLineupGreedy(availablePlayers, formationSlots, context);
  }

  type OptimizerState = { score: number; lineup: LineupPlayer[] };
  const stateCount = 1 << formationSlots.length;
  const candidateMatrix = availablePlayers.map((player) =>
    formationSlots.map((slot) => getBestOrderForPosition(player, slot.position, context))
  );
  let states: Array<OptimizerState | undefined> = new Array(stateCount);
  states[0] = { score: 0, lineup: [] };

  for (let playerIndex = 0; playerIndex < availablePlayers.length; playerIndex++) {
    const player = availablePlayers[playerIndex];
    const nextStates = states.slice();

    for (let mask = 0; mask < stateCount; mask++) {
      const state = states[mask];
      if (!state) continue;

      formationSlots.forEach((slot, slotIndex) => {
        const slotBit = 1 << slotIndex;
        if ((mask & slotBit) !== 0) return;

        const { order: bestOrder, score: bestScore } = candidateMatrix[playerIndex][slotIndex];

        const nextMask = mask | slotBit;
        const candidateScore = state.score + bestScore;
        if (!nextStates[nextMask] || candidateScore > nextStates[nextMask]!.score) {
          nextStates[nextMask] = {
            score: candidateScore,
            lineup: [
              ...state.lineup,
              { playerId: player.id, position: slot.position, order: bestOrder },
            ],
          };
        }
      });
    }

    states = nextStates;
  }

  const targetSize = Math.min(availablePlayers.length, formationSlots.length);
  let bestState: OptimizerState | undefined;
  for (let mask = 0; mask < stateCount; mask++) {
    const assignedCount = mask.toString(2).replaceAll('0', '').length;
    const state = states[mask];
    if (assignedCount !== targetSize || !state) continue;
    if (!bestState || state.score > bestState.score) bestState = state;
  }

  const positionOrder = new Map(formationSlots.map((slot, index) => [slot.position, index]));
  return (bestState?.lineup ?? []).sort(
    (a, b) => (positionOrder.get(a.position) ?? 0) - (positionOrder.get(b.position) ?? 0)
  );
}

/** Greedy fallback for formations with >20 slots (avoids exponential DP) */
function optimizeLineupGreedy(
  availablePlayers: Player[],
  formationSlots: { position: Position }[],
  context: RatingContext = {}
): LineupPlayer[] {
  const used = new Set<string>();
  const lineup: LineupPlayer[] = [];

  for (const slot of formationSlots) {
    let best: { player: Player; order: PlayerOrder; score: number } | null = null;
    for (const player of availablePlayers) {
      if (used.has(player.id)) continue;
      const { order, score } = getBestOrderForPosition(player, slot.position, context);
      if (!best || score > best.score) {
        best = { player, order, score };
      }
    }
    if (best) {
      used.add(best.player.id);
      lineup.push({ playerId: best.player.id, position: slot.position, order: best.order });
    }
  }

  return lineup;
}

// Rank formations by the best possible positional fit of the currently available squad.
export function rankFormationsForPlayers(
  players: Player[],
  formations: Formation[],
  context: RatingContext = {}
): FormationRecommendation[] {
  return formations
    .map((formation) => {
      const lineup = optimizeLineup(players, formation.slots, context);
      const playersById = new Map(players.map((player) => [player.id, player]));
      const totalScore = lineup.reduce((total, lineupPlayer) => {
        const player = playersById.get(lineupPlayer.playerId);
        if (!player) return total;

        return (
          total +
          getPlayerSuitabilityScore(
            player,
            lineupPlayer.position,
            lineupPlayer.order,
            context
          )
        );
      }, 0);

      return {
        formation,
        lineup,
        totalScore,
        averageScore: lineup.length > 0 ? totalScore / lineup.length : 0,
        filledSlots: lineup.length,
      };
    })
    .sort(
      (a, b) =>
        b.filledSlots - a.filledSlots ||
        b.averageScore - a.averageScore ||
        b.totalScore - a.totalScore
    );
}

// Reserve position categories matching Hattrick's reserve slots
export type ReserveCategory = 'goalkeeper' | 'defender' | 'wingback' | 'midfielder' | 'forward' | 'winger' | 'extra';

export interface ReserveSlot {
  category: ReserveCategory;
  player?: Player;
  rating?: number;
}

// Get the primary position type for scoring reserve suitability
const RESERVE_CATEGORY_POSITIONS: Record<ReserveCategory, Position> = {
  goalkeeper: 'keeper',
  defender: 'centralDefender',
  wingback: 'rightBack',
  midfielder: 'innerMidfield',
  forward: 'centralForward',
  winger: 'rightWinger',
  extra: 'innerMidfield', // Extra can be any position
};

// Get best player for a reserve category from available players
export function getBestPlayerForReserve(
  availablePlayers: Player[],
  category: ReserveCategory,
  excludeIds: Set<string> = new Set(),
  context: RatingContext = {}
): { player: Player | undefined; rating: number } {
  const position = RESERVE_CATEGORY_POSITIONS[category];
  let bestPlayer: Player | undefined;
  let bestRating = -1;

  for (const player of availablePlayers) {
    if (excludeIds.has(player.id)) continue;
    if (player.injuryLevel > 0 || player.cards >= 2) continue;

    const rating = getPlayerSuitabilityScore(player, position, 'normal', context);
    if (rating > bestRating) {
      bestRating = rating;
      bestPlayer = player;
    }
  }

  return { player: bestPlayer, rating: bestRating };
}

// Get best players for all reserve slots (2 slots per category)
export function getBestReserves(
  allPlayers: Player[],
  lineupPlayerIds: Set<string>,
  slotsPerCategory: number = 2,
  context: RatingContext = {}
): Record<ReserveCategory, ReserveSlot[]> {
  const categories: ReserveCategory[] = ['goalkeeper', 'defender', 'wingback', 'midfielder', 'forward', 'winger', 'extra'];
  const result: Record<ReserveCategory, ReserveSlot[]> = {
    goalkeeper: [],
    defender: [],
    wingback: [],
    midfielder: [],
    forward: [],
    winger: [],
    extra: [],
  };

  // Get available players (not in lineup)
  const availablePlayers = allPlayers.filter(
    (p) => !lineupPlayerIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2
  );

  const assignedToReserve = new Set<string>();

  // First pass: assign best player to each category
  for (const category of categories) {
    for (let slot = 0; slot < slotsPerCategory; slot++) {
      const { player, rating } = getBestPlayerForReserve(
        availablePlayers,
        category,
        assignedToReserve,
        context
      );

      if (player) {
        result[category].push({ category, player, rating });
        assignedToReserve.add(player.id);
      } else {
        result[category].push({ category });
      }
    }
  }

  return result;
}

// Get category label for display
export const RESERVE_CATEGORY_LABELS: Record<ReserveCategory, string> = {
  goalkeeper: 'Goalkeeper',
  defender: 'Defender',
  wingback: 'Wing Back',
  midfielder: 'Midfielder',
  forward: 'Forward',
  winger: 'Winger',
  extra: 'Extra',
};
