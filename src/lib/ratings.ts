import { Player, Position, PlayerOrder, LineupPlayer, TeamRatings } from '@/types/hattrick';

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
    if (order === 'offensive') return 'CD O';
    if (order === 'towardsWing') return 'CD TW';
    return 'CD';
  }

  // Wing Backs
  if (['rightBack', 'leftBack'].includes(position)) {
    if (order === 'offensive') return 'WB O';
    if (order === 'defensive') return 'WB D';
    if (order === 'towardsMiddle') return 'WB TM';
    return 'WB';
  }

  // Inner Midfielders
  if (['rightInnerMidfield', 'innerMidfield', 'leftInnerMidfield'].includes(position)) {
    if (order === 'offensive') return 'IM O';
    if (order === 'defensive') return 'IM D';
    if (order === 'towardsWing') return 'IM TW';
    return 'IM';
  }

  // Wingers
  if (['rightWinger', 'leftWinger'].includes(position)) {
    if (order === 'offensive') return 'W O';
    if (order === 'defensive') return 'W D';
    if (order === 'towardsMiddle') return 'W TM';
    return 'W';
  }

  // Forwards
  if (['rightForward', 'centralForward', 'leftForward'].includes(position)) {
    if (order === 'defensive') return 'FW D';
    if (order === 'towardsWing') return 'FW TW';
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

  // Calculate contributions based on position type
  if (position === 'keeper') {
    return {
      midfield: 0,
      rightDefense: effectiveSkills.keeper * 0.33,
      centralDefense: effectiveSkills.keeper * 0.34,
      leftDefense: effectiveSkills.keeper * 0.33,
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

// Calculate player rating for display (0-20 scale estimation)
export function calculatePlayerRating(player: Player, position: Position, order: PlayerOrder = 'normal'): number {
  // Use imported rating if available
  if (player.positionRatings) {
    const key = getImportedRatingKey(position, order);
    if (key && player.positionRatings[key] !== undefined) {
      return player.positionRatings[key];
    }
  }

  const primarySkill = getPrimarySkillForPosition(position);
  const skillValue = player.skills[primarySkill];
  
  // Weight form into the rating
  const formFactor = player.form / 8;
  
  return Math.round((skillValue * formFactor) * 10) / 10;
}

// Get rating color based on value
export function getRatingColor(rating: number): string {
  if (rating >= 15) return 'text-purple-600 dark:text-purple-400';
  if (rating >= 10) return 'text-blue-600 dark:text-blue-400';
  if (rating >= 7) return 'text-green-600 dark:text-green-400';
  if (rating >= 5) return 'text-yellow-600 dark:text-yellow-400';
  if (rating >= 3) return 'text-orange-600 dark:text-orange-400';
  return 'text-red-600 dark:text-red-400';
}

// Get skill level name
export function getSkillLevelName(level: number): string {
  const baseLevel = Math.floor(level);
  const subLevel = level - baseLevel;
  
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
  order: PlayerOrder = 'normal'
): number {
  // Use imported rating if available (prioritize external tool accuracy)
  if (player.positionRatings) {
    const key = getImportedRatingKey(position, order);
    if (key && player.positionRatings[key] !== undefined) {
      return player.positionRatings[key];
    }
  }

  const contribution = calculatePlayerContribution(player, position, order);
  
  // Weights based on Hattrick's relative importance of ratings
  // Midfield is generally considered twice as important as defense or attack sectors
  return (
    contribution.midfield * 2.0 +
    contribution.centralDefense * 1.0 +
    (contribution.rightDefense + contribution.leftDefense) * 0.8 +
    contribution.centralAttack * 1.0 +
    (contribution.rightAttack + contribution.leftAttack) * 0.8
  );
}

// Find the best players for each slot in a formation
export function optimizeLineup(
  players: Player[],
  formationSlots: { position: Position }[]
): LineupPlayer[] {
  // Filter out unavailable players (injured > 0 or suspended >= 2 cards)
  // Bruised players (injuryLevel === 0) are available
  const availablePlayers = players.filter((p) => p.injuryLevel <= 0 && p.cards < 2);
  
  if (availablePlayers.length === 0) return [];

  const result: LineupPlayer[] = [];
  const assignedPlayerIds = new Set<string>();

  // Order of importance for filling positions in Hattrick
  const positionPriority = (p: Position): number => {
    if (p === 'keeper') return 0;
    if (p.includes('InnerMidfield') || p === 'innerMidfield') return 1;
    if (p.includes('Forward')) return 2;
    if (p.includes('CentralDefender')) return 3;
    if (p.includes('Winger')) return 4;
    return 5;
  };

  // Sort slots by priority
  const sortedSlots = [...formationSlots].sort((a, b) => 
    positionPriority(a.position) - positionPriority(b.position)
  );

  // Valid orders for generic positions
  const orders: PlayerOrder[] = ['normal', 'offensive', 'defensive', 'towardsMiddle', 'towardsWing'];

  for (const slot of sortedSlots) {
    let bestPlayer: Player | null = null;
    let bestScore = -1;
    let bestOrder: PlayerOrder = 'normal';

    for (const player of availablePlayers) {
      if (assignedPlayerIds.has(player.id)) continue;

      // Check all valid orders for this position
      for (const order of orders) {
        // Optimization: Skip invalid orders for certain positions to save compute
        // e.g. Keeper only has 'normal'
        if (slot.position === 'keeper' && order !== 'normal') continue;
        
        // Basic order validity check based on matrix existence or imported key existence
        // For calculated ratings, if matrix entry is missing it returns 0s, resulting in low score.
        // For imported ratings, getImportedRatingKey returns null if invalid.
        
        // If using imported ratings, strictly check if key exists
        if (player.positionRatings) {
           const key = getImportedRatingKey(slot.position, order);
           if (!key || player.positionRatings[key] === undefined) continue;
        } else {
           // For calculated, check if the matrix has this order defined
           // We can optimistically check; if it returns 0 contribution, score is low.
           // However, let's roughly filter to standard Hattrick orders
           if (slot.position.includes('CentralDefender') && ['towardsMiddle', 'defensive'].includes(order)) continue; // No Def/TM for CD usually (except new HT changes? sticking to standard)
           if (slot.position.includes('Back') && ['towardsWing'].includes(order)) continue;
           if (slot.position.includes('Winger') && ['towardsWing'].includes(order)) continue; // Winger has TM, Off, Def, Normal
           if (slot.position.includes('Forward') && ['offensive', 'towardsMiddle'].includes(order)) continue; // FW has Def, TW, Normal
        }

        const score = getPlayerSuitabilityScore(player, slot.position, order);
        if (score > bestScore) {
          bestScore = score;
          bestPlayer = player;
          bestOrder = order;
        }
      }
    }

    if (bestPlayer) {
      result.push({
        playerId: bestPlayer.id,
        position: slot.position,
        order: bestOrder,
      });
      assignedPlayerIds.add(bestPlayer.id);
    }
  }

  return result;
}
