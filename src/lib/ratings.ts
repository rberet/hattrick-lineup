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

// Contribution weights for each position/order combination
// Based on Hattrick's match engine calculations
interface PositionContribution {
  midfield: number;
  rightDefense: number;
  centralDefense: number;
  leftDefense: number;
  rightAttack: number;
  centralAttack: number;
  leftAttack: number;
}

type ContributionMatrix = {
  [K in Position]: {
    [O in PlayerOrder]?: PositionContribution;
  };
};

// Simplified contribution matrix based on Hattrick formulas
const CONTRIBUTION_MATRIX: ContributionMatrix = {
  keeper: {
    normal: { midfield: 0, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0, centralAttack: 0, leftAttack: 0 },
  },
  rightBack: {
    normal: { midfield: 0.19, rightDefense: 0.4, centralDefense: 0.12, leftDefense: 0, rightAttack: 0.13, centralAttack: 0, leftAttack: 0 },
    offensive: { midfield: 0.26, rightDefense: 0.33, centralDefense: 0.09, leftDefense: 0, rightAttack: 0.2, centralAttack: 0.02, leftAttack: 0 },
    defensive: { midfield: 0.1, rightDefense: 0.47, centralDefense: 0.16, leftDefense: 0, rightAttack: 0.05, centralAttack: 0, leftAttack: 0 },
    towardsMiddle: { midfield: 0.26, rightDefense: 0.26, centralDefense: 0.2, leftDefense: 0, rightAttack: 0.05, centralAttack: 0.04, leftAttack: 0 },
  },
  leftBack: {
    normal: { midfield: 0.19, rightDefense: 0, centralDefense: 0.12, leftDefense: 0.4, rightAttack: 0, centralAttack: 0, leftAttack: 0.13 },
    offensive: { midfield: 0.26, rightDefense: 0, centralDefense: 0.09, leftDefense: 0.33, rightAttack: 0, centralAttack: 0.02, leftAttack: 0.2 },
    defensive: { midfield: 0.1, rightDefense: 0, centralDefense: 0.16, leftDefense: 0.47, rightAttack: 0, centralAttack: 0, leftAttack: 0.05 },
    towardsMiddle: { midfield: 0.26, rightDefense: 0, centralDefense: 0.2, leftDefense: 0.26, rightAttack: 0, centralAttack: 0.04, leftAttack: 0.05 },
  },
  rightCentralDefender: {
    normal: { midfield: 0.05, rightDefense: 0.24, centralDefense: 0.52, leftDefense: 0.08, rightAttack: 0, centralAttack: 0, leftAttack: 0 },
    offensive: { midfield: 0.13, rightDefense: 0.19, centralDefense: 0.42, leftDefense: 0.06, rightAttack: 0.01, centralAttack: 0.03, leftAttack: 0 },
    towardsWing: { midfield: 0.03, rightDefense: 0.4, centralDefense: 0.4, leftDefense: 0.05, rightAttack: 0.02, centralAttack: 0, leftAttack: 0 },
  },
  centralDefender: {
    normal: { midfield: 0.05, rightDefense: 0.16, centralDefense: 0.58, leftDefense: 0.16, rightAttack: 0, centralAttack: 0, leftAttack: 0 },
    offensive: { midfield: 0.13, rightDefense: 0.12, centralDefense: 0.48, leftDefense: 0.12, rightAttack: 0, centralAttack: 0.04, leftAttack: 0 },
  },
  leftCentralDefender: {
    normal: { midfield: 0.05, rightDefense: 0.08, centralDefense: 0.52, leftDefense: 0.24, rightAttack: 0, centralAttack: 0, leftAttack: 0 },
    offensive: { midfield: 0.13, rightDefense: 0.06, centralDefense: 0.42, leftDefense: 0.19, rightAttack: 0, centralAttack: 0.03, leftAttack: 0.01 },
    towardsWing: { midfield: 0.03, rightDefense: 0.05, centralDefense: 0.4, leftDefense: 0.4, rightAttack: 0, centralAttack: 0, leftAttack: 0.02 },
  },
  rightWinger: {
    normal: { midfield: 0.38, rightDefense: 0.13, centralDefense: 0, leftDefense: 0, rightAttack: 0.31, centralAttack: 0, leftAttack: 0 },
    offensive: { midfield: 0.3, rightDefense: 0.06, centralDefense: 0, leftDefense: 0, rightAttack: 0.43, centralAttack: 0.02, leftAttack: 0 },
    defensive: { midfield: 0.42, rightDefense: 0.24, centralDefense: 0.01, leftDefense: 0, rightAttack: 0.13, centralAttack: 0, leftAttack: 0 },
    towardsMiddle: { midfield: 0.45, rightDefense: 0.08, centralDefense: 0.02, leftDefense: 0, rightAttack: 0.18, centralAttack: 0.07, leftAttack: 0 },
  },
  leftWinger: {
    normal: { midfield: 0.38, rightDefense: 0, centralDefense: 0, leftDefense: 0.13, rightAttack: 0, centralAttack: 0, leftAttack: 0.31 },
    offensive: { midfield: 0.3, rightDefense: 0, centralDefense: 0, leftDefense: 0.06, rightAttack: 0, centralAttack: 0.02, leftAttack: 0.43 },
    defensive: { midfield: 0.42, rightDefense: 0, centralDefense: 0.01, leftDefense: 0.24, rightAttack: 0, centralAttack: 0, leftAttack: 0.13 },
    towardsMiddle: { midfield: 0.45, rightDefense: 0, centralDefense: 0.02, leftDefense: 0.08, rightAttack: 0, centralAttack: 0.07, leftAttack: 0.18 },
  },
  rightInnerMidfield: {
    normal: { midfield: 0.75, rightDefense: 0.04, centralDefense: 0.09, leftDefense: 0.02, rightAttack: 0.09, centralAttack: 0.11, leftAttack: 0.02 },
    offensive: { midfield: 0.64, rightDefense: 0.02, centralDefense: 0.05, leftDefense: 0.01, rightAttack: 0.12, centralAttack: 0.19, leftAttack: 0.04 },
    defensive: { midfield: 0.76, rightDefense: 0.07, centralDefense: 0.14, leftDefense: 0.04, rightAttack: 0.04, centralAttack: 0.06, leftAttack: 0.01 },
    towardsWing: { midfield: 0.68, rightDefense: 0.08, centralDefense: 0.06, leftDefense: 0.01, rightAttack: 0.21, centralAttack: 0.04, leftAttack: 0.01 },
  },
  innerMidfield: {
    normal: { midfield: 0.82, rightDefense: 0.03, centralDefense: 0.11, leftDefense: 0.03, rightAttack: 0.05, centralAttack: 0.15, leftAttack: 0.05 },
    offensive: { midfield: 0.7, rightDefense: 0.02, centralDefense: 0.06, leftDefense: 0.02, rightAttack: 0.08, centralAttack: 0.24, leftAttack: 0.08 },
    defensive: { midfield: 0.83, rightDefense: 0.05, centralDefense: 0.17, leftDefense: 0.05, rightAttack: 0.02, centralAttack: 0.08, leftAttack: 0.02 },
  },
  leftInnerMidfield: {
    normal: { midfield: 0.75, rightDefense: 0.02, centralDefense: 0.09, leftDefense: 0.04, rightAttack: 0.02, centralAttack: 0.11, leftAttack: 0.09 },
    offensive: { midfield: 0.64, rightDefense: 0.01, centralDefense: 0.05, leftDefense: 0.02, rightAttack: 0.04, centralAttack: 0.19, leftAttack: 0.12 },
    defensive: { midfield: 0.76, rightDefense: 0.04, centralDefense: 0.14, leftDefense: 0.07, rightAttack: 0.01, centralAttack: 0.06, leftAttack: 0.04 },
    towardsWing: { midfield: 0.68, rightDefense: 0.01, centralDefense: 0.06, leftDefense: 0.08, rightAttack: 0.01, centralAttack: 0.04, leftAttack: 0.21 },
  },
  rightForward: {
    normal: { midfield: 0.13, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.3, centralAttack: 0.33, leftAttack: 0.04 },
    defensive: { midfield: 0.24, rightDefense: 0.02, centralDefense: 0.02, leftDefense: 0, rightAttack: 0.22, centralAttack: 0.23, leftAttack: 0.03 },
    towardsWing: { midfield: 0.09, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.47, centralAttack: 0.19, leftAttack: 0.02 },
  },
  centralForward: {
    normal: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.1, centralAttack: 0.45, leftAttack: 0.1 },
    defensive: { midfield: 0.27, rightDefense: 0.01, centralDefense: 0.02, leftDefense: 0.01, rightAttack: 0.07, centralAttack: 0.32, leftAttack: 0.07 },
    towardsWing: { midfield: 0.1, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.22, centralAttack: 0.27, leftAttack: 0.22 },
  },
  leftForward: {
    normal: { midfield: 0.13, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.04, centralAttack: 0.33, leftAttack: 0.3 },
    defensive: { midfield: 0.24, rightDefense: 0, centralDefense: 0.02, leftDefense: 0.02, rightAttack: 0.03, centralAttack: 0.23, leftAttack: 0.22 },
    towardsWing: { midfield: 0.09, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0.02, centralAttack: 0.19, leftAttack: 0.47 },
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

// Calculate effective skill based on form and stamina
export function calculateEffectiveSkill(
  baseSkill: number,
  form: number,
  stamina: number,
  loyalty: number = 0,
  motherClubBonus: boolean = false
): number {
  // Form multiplier (form affects player performance)
  const formMultiplier = 0.3 + (form / 10) * 0.7;
  
  // Stamina factor (affects late game performance)
  const staminaFactor = Math.min(1, stamina / 9);
  
  // Loyalty bonus (up to +1 skill after 3 years)
  const loyaltyBonus = Math.min(1, loyalty / 20);
  
  // Mother club bonus
  const mcBonus = motherClubBonus ? 0.5 : 0;
  
  return (baseSkill + loyaltyBonus + mcBonus) * formMultiplier * (0.8 + staminaFactor * 0.2);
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

// Calculate player's contribution at a specific position
export function calculatePlayerContribution(
  player: Player,
  position: Position,
  order: PlayerOrder = 'normal'
): PositionContribution {
  const contribution = CONTRIBUTION_MATRIX[position]?.[order] || CONTRIBUTION_MATRIX[position]?.['normal'];
  
  if (!contribution) {
    return { midfield: 0, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: 0, centralAttack: 0, leftAttack: 0 };
  }

  // Calculate effective skills
  const effectiveSkills = {
    keeper: calculateEffectiveSkill(player.skills.keeper, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
    defending: calculateEffectiveSkill(player.skills.defending, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
    playmaking: calculateEffectiveSkill(player.skills.playmaking, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
    winger: calculateEffectiveSkill(player.skills.winger, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
    passing: calculateEffectiveSkill(player.skills.passing, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
    scoring: calculateEffectiveSkill(player.skills.scoring, player.form, player.skills.stamina, player.loyalty, player.motherClubBonus),
  };

  // Keeper: primary keeper skill + secondary defending skill (Hattrick model)
  // Keeper skill dominates central defense, defending skill contributes to sides
  if (position === 'keeper') {
    const keeperDefense = effectiveSkills.keeper * 0.75 + effectiveSkills.defending * 0.25;
    return {
      midfield: 0,
      rightDefense: keeperDefense * 0.28,
      centralDefense: keeperDefense * 0.44,
      leftDefense: keeperDefense * 0.28,
      rightAttack: 0,
      centralAttack: 0,
      leftAttack: 0,
    };
  }

  // For field players, calculate based on relevant skills
  const defenseValue = effectiveSkills.defending;
  const midfieldValue = effectiveSkills.playmaking;
  const wingerValue = effectiveSkills.winger;
  const scoringValue = effectiveSkills.scoring;
  const passingValue = effectiveSkills.passing;

  // Determine primary skill based on position
  let primaryValue = midfieldValue;
  if (position.includes('Defender') || position.includes('Back')) {
    primaryValue = defenseValue;
  } else if (position.includes('Winger')) {
    primaryValue = wingerValue;
  } else if (position.includes('Forward')) {
    primaryValue = scoringValue;
  }

  return {
    midfield: contribution.midfield * midfieldValue,
    rightDefense: contribution.rightDefense * (position.includes('Back') || position.includes('Defender') ? defenseValue : primaryValue),
    centralDefense: contribution.centralDefense * (position.includes('Defender') ? defenseValue : primaryValue),
    leftDefense: contribution.leftDefense * (position.includes('Back') || position.includes('Defender') ? defenseValue : primaryValue),
    rightAttack: contribution.rightAttack * (position.includes('Forward') ? scoringValue : position.includes('Winger') ? wingerValue : passingValue),
    centralAttack: contribution.centralAttack * (position.includes('Forward') ? scoringValue : passingValue),
    leftAttack: contribution.leftAttack * (position.includes('Forward') ? scoringValue : position.includes('Winger') ? wingerValue : passingValue),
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

function getPositionSkillWeights(position: Position, order: PlayerOrder): SkillWeights {
  if (position === 'keeper') return { keeper: 1 };

  if (position === 'rightBack' || position === 'leftBack') {
    if (order === 'offensive') return { defending: 0.35, winger: 0.35, passing: 0.2, playmaking: 0.1 };
    if (order === 'defensive') return { defending: 0.75, winger: 0.1, passing: 0.1, playmaking: 0.05 };
    if (order === 'towardsMiddle') return { defending: 0.55, playmaking: 0.25, passing: 0.15, winger: 0.05 };
    return { defending: 0.55, winger: 0.2, passing: 0.15, playmaking: 0.1 };
  }

  if (
    position === 'rightCentralDefender' ||
    position === 'centralDefender' ||
    position === 'leftCentralDefender'
  ) {
    if (order === 'offensive') return { defending: 0.55, playmaking: 0.25, passing: 0.2 };
    if (order === 'towardsWing') return { defending: 0.6, winger: 0.2, passing: 0.15, playmaking: 0.05 };
    return { defending: 0.7, passing: 0.15, playmaking: 0.15 };
  }

  if (position.includes('Winger')) {
    if (order === 'offensive') return { winger: 0.65, passing: 0.2, scoring: 0.1, playmaking: 0.05 };
    if (order === 'defensive') return { winger: 0.5, defending: 0.25, playmaking: 0.15, passing: 0.1 };
    if (order === 'towardsMiddle') return { winger: 0.4, playmaking: 0.4, passing: 0.15, defending: 0.05 };
    return { winger: 0.65, playmaking: 0.15, passing: 0.15, defending: 0.05 };
  }

  if (position.includes('InnerMidfield') || position === 'innerMidfield') {
    if (order === 'offensive') return { playmaking: 0.5, passing: 0.25, scoring: 0.2, defending: 0.05 };
    if (order === 'defensive') return { playmaking: 0.55, defending: 0.3, passing: 0.1, scoring: 0.05 };
    if (order === 'towardsWing') return { playmaking: 0.45, winger: 0.3, passing: 0.15, defending: 0.1 };
    return { playmaking: 0.6, passing: 0.2, defending: 0.15, scoring: 0.05 };
  }

  if (order === 'defensive') return { scoring: 0.45, passing: 0.25, playmaking: 0.25, defending: 0.05 };
  if (order === 'towardsWing') return { scoring: 0.45, winger: 0.3, passing: 0.2, playmaking: 0.05 };
  return { scoring: 0.6, passing: 0.25, playmaking: 0.1, winger: 0.05 };
}

function getEffectiveSkills(player: Player): Player['skills'] {
  return Object.fromEntries(
    Object.entries(player.skills).map(([skill, value]) => [
      skill,
      calculateEffectiveSkill(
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

  switch (tacticType) {
    case 'pressing':
      return skills.stamina * 0.07 + skills.defending * 0.03 + (player.specialty === 'powerful' ? 0.35 : 0);
    case 'counterAttacks':
      return skills.defending * 0.04 + skills.passing * 0.07 + player.experience * 0.025 + (order === 'defensive' ? 0.15 : 0);
    case 'attackInTheMiddle':
      return skills.passing * 0.06 + skills.playmaking * 0.04 + (isCentral ? 0.25 : 0) + (order === 'towardsMiddle' ? 0.15 : 0);
    case 'attackOnWings':
      return skills.winger * 0.07 + skills.passing * 0.05 + (isWide ? 0.25 : 0) + (order === 'towardsWing' ? 0.15 : 0);
    case 'playCreatively':
      return skills.passing * 0.05 + player.experience * 0.025 + (player.specialty !== 'none' ? 0.45 : 0);
    case 'longShots':
      return skills.playmaking * 0.05 + skills.scoring * 0.05 + skills.setPieces * 0.025 + (isMidfielderOrForward ? 0.15 : 0);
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
  if (rating >= 15) return 'text-purple-600 dark:text-purple-400';
  if (rating >= 12) return 'text-indigo-600 dark:text-indigo-400';
  if (rating >= 9) return 'text-blue-600 dark:text-blue-400';
  if (rating >= 7) return 'text-green-600 dark:text-green-400';
  if (rating >= 5) return 'text-yellow-600 dark:text-yellow-400';
  if (rating >= 3) return 'text-orange-600 dark:text-orange-400';
  return 'text-red-600 dark:text-red-400';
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
