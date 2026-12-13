import {
  Player,
  Position,
  PlayerOrder,
  LineupPlayer,
  TeamRatings,
  TacticType,
  PlayStyle,
  Formation,
  ImportedRatingKey,
} from '@/types/hattrick';
import { getValidOrdersForPosition } from '@/lib/formations';
import {
  FORM_FACTOR_BY_LEVEL,
  STAMINA_FACTOR_BY_LEVEL,
  factorFromTable,
} from '@/lib/skill-factors';
import { calculateMatchPrediction, DEFAULT_HOME_ADVANTAGE } from '@/lib/match-prediction';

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

interface DefenseCoeffs {
  keeper?: number;
  defending?: number;
}

interface PositionContribution {
  midfield: number; // playmaking
  rightDefense: number | DefenseCoeffs; // defending (or keeper + defending for GK)
  centralDefense: number | DefenseCoeffs; // defending (or keeper + defending for GK)
  leftDefense: number | DefenseCoeffs; // defending (or keeper + defending for GK)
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
    // Official Wiki Goalkeeper:
    //   Central Defence: 87% Goalkeeping + 35% Defending
    //   Each Side Defence (Left & Right): 61% Goalkeeping + 25% Defending
    normal: {
      midfield: 0,
      rightDefense: { keeper: 0.61, defending: 0.25 },
      centralDefense: { keeper: 0.87, defending: 0.35 },
      leftDefense: { keeper: 0.61, defending: 0.25 },
      rightAttack: NO_ATTACK,
      centralAttack: NO_ATTACK,
      leftAttack: NO_ATTACK,
    },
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
    // Official Wiki Winger (midfielder) contribution percentages
    normal: { midfield: 0.455, rightDefense: 0.349, centralDefense: 0.201, leftDefense: 0, rightAttack: { winger: 0.854, passing: 0.26 }, centralAttack: { passing: 0.104 }, leftAttack: NO_ATTACK },
    offensive: { midfield: 0.3, rightDefense: 0.216, centralDefense: 0.125, leftDefense: 0, rightAttack: { winger: 1.0, passing: 0.29 }, centralAttack: { passing: 0.13 }, leftAttack: NO_ATTACK },
    defensive: { midfield: 0.3, rightDefense: 0.61, centralDefense: 0.264, leftDefense: 0, rightAttack: { winger: 0.69, passing: 0.21 }, centralAttack: { passing: 0.052 }, leftAttack: NO_ATTACK },
    towardsMiddle: { midfield: 0.55, rightDefense: 0.284, centralDefense: 0.25, leftDefense: 0, rightAttack: { winger: 0.74, passing: 0.21 }, centralAttack: { passing: 0.16 }, leftAttack: NO_ATTACK },
  },
  leftWinger: {
    normal: { midfield: 0.455, rightDefense: 0, centralDefense: 0.201, leftDefense: 0.349, rightAttack: NO_ATTACK, centralAttack: { passing: 0.104 }, leftAttack: { winger: 0.854, passing: 0.26 } },
    offensive: { midfield: 0.3, rightDefense: 0, centralDefense: 0.125, leftDefense: 0.216, rightAttack: NO_ATTACK, centralAttack: { passing: 0.13 }, leftAttack: { winger: 1.0, passing: 0.29 } },
    defensive: { midfield: 0.3, rightDefense: 0, centralDefense: 0.264, leftDefense: 0.61, rightAttack: NO_ATTACK, centralAttack: { passing: 0.052 }, leftAttack: { winger: 0.69, passing: 0.21 } },
    towardsMiddle: { midfield: 0.55, rightDefense: 0, centralDefense: 0.25, leftDefense: 0.284, rightAttack: NO_ATTACK, centralAttack: { passing: 0.16 }, leftAttack: { winger: 0.74, passing: 0.21 } },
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
    // Official Wiki Forward contribution percentages
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 }, centralAttack: { scoring: 1.0, passing: 0.369 }, leftAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 } },
    defensive: { midfield: 0.406, rightDefense: 0.02, centralDefense: 0.02, leftDefense: 0, rightAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 }, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 } },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.451, passing: 0.18, winger: 0.522 }, centralAttack: { scoring: 0.607, passing: 0.261 }, leftAttack: { scoring: 0.182 } },
  },
  centralForward: {
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 }, centralAttack: { scoring: 1.0, passing: 0.369 }, leftAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 } },
    defensive: { midfield: 0.406, rightDefense: 0.01, centralDefense: 0.02, leftDefense: 0.01, rightAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 }, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 } },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.316, passing: 0.09, winger: 0.261 }, centralAttack: { scoring: 0.607, passing: 0.261 }, leftAttack: { scoring: 0.316, passing: 0.09, winger: 0.261 } },
  },
  leftForward: {
    normal: { midfield: 0.25, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 }, centralAttack: { scoring: 1.0, passing: 0.369 }, leftAttack: { scoring: 0.224, passing: 0.122, winger: 0.19 } },
    defensive: { midfield: 0.406, rightDefense: 0, centralDefense: 0.02, leftDefense: 0.02, rightAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 }, centralAttack: { scoring: 0.583, passing: 0.583 }, leftAttack: { scoring: 0.109, winger: 0.124, passing: 0.215 } },
    towardsWing: { midfield: 0.15, rightDefense: 0, centralDefense: 0, leftDefense: 0, rightAttack: { scoring: 0.182 }, centralAttack: { scoring: 0.607, passing: 0.261 }, leftAttack: { scoring: 0.451, passing: 0.18, winger: 0.522 } },
  },
};

// Map Position and Order to imported rating keys
export function getImportedRatingKey(position: Position, order: PlayerOrder = 'normal'): ImportedRatingKey | null {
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

// Calculate effective skill based on form, stamina, loyalty, mother club bonus
// and experience. Per the official Hattrick wiki:
//   - Loyalty adds up to +1.0 skill level (loyalty / 20)
//   - Mother club bonus adds +0.5 skill level (excluded for stamina)
//   - Experience adds log10(experience) * (4 / 3) skill levels
export function calculateEffectiveSkill(
  baseSkill: number,
  form: number,
  stamina: number,
  loyalty: number = 0,
  motherClubBonus: boolean = false,
  experience: number = 1
): number {
  const formMultiplier = factorFromTable(FORM_FACTOR_BY_LEVEL, form);
  const staminaFactor = factorFromTable(STAMINA_FACTOR_BY_LEVEL, stamina);
  const loyaltyBonus = Math.min(1, Math.max(0, loyalty) / 20);
  const mcBonus = motherClubBonus ? 0.5 : 0;
  const xpBonus = experience > 1 ? Math.log10(experience) * (4 / 3) : 0;

  return (baseSkill + loyaltyBonus + mcBonus + xpBonus) * formMultiplier * staminaFactor;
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

  // Effective skills; stamina itself gets no loyalty/mother-club/experience bonus (wiki).
  const withBonus = (skill: number) =>
    calculateEffectiveSkill(
      skill,
      player.form,
      player.skills.stamina,
      player.loyalty,
      player.motherClubBonus,
      player.experience
    );
  const effectiveSkills = {
    keeper: withBonus(player.skills.keeper),
    defending: withBonus(player.skills.defending),
    playmaking: withBonus(player.skills.playmaking),
    winger: withBonus(player.skills.winger),
    passing: withBonus(player.skills.passing),
    scoring: withBonus(player.skills.scoring),
  };

  const defenseValue = (coeffs: number | DefenseCoeffs) => {
    if (typeof coeffs === 'number') {
      return coeffs * effectiveSkills.defending;
    }
    return (
      (coeffs.keeper ?? 0) * effectiveSkills.keeper +
      (coeffs.defending ?? 0) * effectiveSkills.defending
    );
  };

  const attackValue = (coeffs: AttackCoeffs) =>
    (coeffs.winger ?? 0) * effectiveSkills.winger +
    (coeffs.passing ?? 0) * effectiveSkills.passing +
    (coeffs.scoring ?? 0) * effectiveSkills.scoring;

  return {
    midfield: contribution.midfield * effectiveSkills.playmaking,
    rightDefense: defenseValue(contribution.rightDefense),
    centralDefense: defenseValue(contribution.centralDefense),
    leftDefense: defenseValue(contribution.leftDefense),
    rightAttack: attackValue(contribution.rightAttack),
    centralAttack: attackValue(contribution.centralAttack),
    leftAttack: attackValue(contribution.leftAttack),
  };
}

// Overcrowding penalties (per central group, applied to ALL skills/contributions
// of players in that group), official Hattrick wiki:
//   2 CD −3.6% / 3 CD −10%; 2 IM −6.5% / 3 IM −17.5%; 2 FW −5.5% / 3 FW −13.5%.
const OVERCROWDING_PENALTY = {
  centralDefender: { two: 0.036, three: 0.1 },
  innerMidfield: { two: 0.065, three: 0.175 },
  forward: { two: 0.055, three: 0.135 },
} as const;

type CentralGroup = keyof typeof OVERCROWDING_PENALTY;

function getCentralGroup(position: Position): CentralGroup | null {
  if (position === 'rightCentralDefender' || position === 'centralDefender' || position === 'leftCentralDefender') {
    return 'centralDefender';
  }
  if (position === 'rightInnerMidfield' || position === 'innerMidfield' || position === 'leftInnerMidfield') {
    return 'innerMidfield';
  }
  if (position === 'rightForward' || position === 'centralForward' || position === 'leftForward') {
    return 'forward';
  }
  return null;
}

// Raw contribution sums are divided by 4 (4 sub-levels per rating level) to
// land on Hattrick's 0-20 display scale used in-game and by the match predictor.
const DISPLAY_SCALE_DIVISOR = 4;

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

  // Resolve active (available) lineup entries first so overcrowding counts only active players
  const activeEntries: Array<{ player: Player; lineupPlayer: LineupPlayer; group: CentralGroup | null }> = [];
  const groupCounts: Record<CentralGroup, number> = {
    centralDefender: 0,
    innerMidfield: 0,
    forward: 0,
  };

  for (const lineupPlayer of lineup) {
    const player = players.find((p) => p.id === lineupPlayer.playerId);
    if (!player) continue;
    if (player.injuryLevel > 0 || player.cards >= 2) continue;

    const group = getCentralGroup(lineupPlayer.position);
    if (group) groupCounts[group] += 1;
    activeEntries.push({ player, lineupPlayer, group });
  }

  const groupMultiplier = (group: CentralGroup | null): number => {
    if (!group) return 1;
    const count = groupCounts[group];
    const p = OVERCROWDING_PENALTY[group];
    const pen = count >= 3 ? p.three : count === 2 ? p.two : 0;
    return 1 - pen;
  };

  for (const { player, lineupPlayer, group } of activeEntries) {
    const contribution = calculatePlayerContribution(player, lineupPlayer.position, lineupPlayer.order);
    const mult = groupMultiplier(group);

    ratings.midfield += contribution.midfield * mult;
    ratings.rightDefense += contribution.rightDefense * mult;
    ratings.centralDefense += contribution.centralDefense * mult;
    ratings.leftDefense += contribution.leftDefense * mult;
    ratings.rightAttack += contribution.rightAttack * mult;
    ratings.centralAttack += contribution.centralAttack * mult;
    ratings.leftAttack += contribution.leftAttack * mult;
  }

  for (const key of Object.keys(ratings) as Array<keyof TeamRatings>) {
    ratings[key] /= DISPLAY_SCALE_DIVISOR;
  }

  return ratings;
}

export interface TacticalRatingModifiers {
  defenseModifier: number;
  centerDefenseModifier: number;
  sideDefenseModifier: number;
  attackModifier: number;
  midfieldModifier: number;
  centerAttackModifier: number;
  wingAttackModifier: number;
  notes: string[];
}

export function calculateEffectiveTeamRatings(
  base: TeamRatings,
  tactic: TacticType = 'normal',
  playStyle: PlayStyle = 'neutral'
): { ratings: TeamRatings; modifiers: TacticalRatingModifiers } {
  let defMod = 1;
  let centerDefMod = 1;
  let sideDefMod = 1;
  let attMod = 1;
  let midMod = 1;
  const centerAttMod = 1;
  const wingAttMod = 1;
  const notes: string[] = [];

  // Official Hattrick Wiki Coach play style modifiers (relative to Neutral coach):
  //   Defensive Coach: +14% Defense, −8% Attack
  //   Offensive Coach: +8% Attack, −11% Defense
  if (playStyle === 'defensive') {
    defMod *= 1.14;
    attMod *= 0.92;
    notes.push('Defensive Coach: +14% Def, −8% Att');
  } else if (playStyle === 'offensive') {
    defMod *= 0.89;
    attMod *= 1.08;
    notes.push('Offensive Coach: +8% Att, −11% Def');
  }

  // Official Hattrick Tactics rating penalties:
  //   Counter-Attacks: −7% Midfield
  //   AIM: weakens side defenses (~−10%), redirects wing chances to center (no attack rating boost)
  //   AoW: weakens central defense (~−10%), redirects central chances to wings (no attack rating boost)
  //   Play Creatively: weakens all defense (~−7.5%), increases Special Events
  if (tactic === 'counterAttacks') {
    midMod *= 0.93;
    notes.push('Counter-Attacks: −7% Midfield');
  } else if (tactic === 'attackInTheMiddle') {
    sideDefMod *= 0.9;
    notes.push('AIM: −10% Side Def (redirects chances to center)');
  } else if (tactic === 'attackOnWings') {
    centerDefMod *= 0.9;
    notes.push('AoW: −10% Central Def (redirects chances to wings)');
  } else if (tactic === 'playCreatively') {
    defMod *= 0.925;
    notes.push('Play Creatively: −7.5% Defense (+Special Events)');
  }

  const effective: TeamRatings = {
    midfield: Math.round(base.midfield * midMod * 10) / 10,
    rightDefense: Math.round(base.rightDefense * defMod * sideDefMod * 10) / 10,
    centralDefense: Math.round(base.centralDefense * defMod * centerDefMod * 10) / 10,
    leftDefense: Math.round(base.leftDefense * defMod * sideDefMod * 10) / 10,
    rightAttack: Math.round(base.rightAttack * attMod * wingAttMod * 10) / 10,
    centralAttack: Math.round(base.centralAttack * attMod * centerAttMod * 10) / 10,
    leftAttack: Math.round(base.leftAttack * attMod * wingAttMod * 10) / 10,
  };

  return {
    ratings: effective,
    modifiers: {
      defenseModifier: defMod,
      centerDefenseModifier: centerDefMod,
      sideDefenseModifier: sideDefMod,
      attackModifier: attMod,
      midfieldModifier: midMod,
      centerAttackModifier: centerAttMod,
      wingAttackModifier: wingAttMod,
      notes,
    },
  };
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
  if (position === 'keeper') return { keeper: 0.72, defending: 0.28 };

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
  // Loyalty, mother club bonus and experience apply to all skills except stamina (wiki)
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
            player.motherClubBonus,
            player.experience
          ),
    ])
  ) as unknown as Player['skills'];
}

function calculateBasePositionRating(
  player: Player,
  position: Position,
  order: PlayerOrder,
  effectiveSkills: Player['skills'] = getEffectiveSkills(player)
): number {
  const importedKey = getImportedRatingKey(position, order);
  const importedRating = importedKey ? player.positionRatings?.[importedKey] : undefined;
  if (importedRating !== undefined) return importedRating;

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
  tacticType: TacticType,
  skills: Player['skills'] = getEffectiveSkills(player)
): number {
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

function calculatePlayStyleBonus(
  player: Player,
  order: PlayerOrder,
  playStyle: PlayStyle,
  skills: Player['skills'] = getEffectiveSkills(player)
): number {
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
  const skills = getEffectiveSkills(player);
  const baseRating = calculateBasePositionRating(player, position, order, skills);
  const tacticBonus = calculateTacticBonus(player, position, order, tacticType, skills);
  const playStyleBonus = calculatePlayStyleBonus(player, order, playStyle, skills);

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

  for (const order of getValidOrdersForPosition(position)) {
    const score = getPlayerSuitabilityScore(player, position, order, context);
    if (score > bestScore) {
      bestScore = score;
      bestOrder = order;
    }
  }

  return { order: bestOrder, score: bestScore };
}

interface OptimizeResult {
  lineup: LineupPlayer[];
  totalScore: number;
}

// Find the globally best assignment for all slots in a formation.
export function optimizeLineup(
  players: Player[],
  formationSlots: { position: Position }[],
  context: RatingContext = {}
): LineupPlayer[] {
  return optimizeLineupDetailed(players, formationSlots, context).lineup;
}

function optimizeLineupDetailed(
  players: Player[],
  formationSlots: { position: Position }[],
  context: RatingContext = {}
): OptimizeResult {
  const availablePlayers = players.filter((p) => p.injuryLevel <= 0 && p.cards < 2);
  if (availablePlayers.length === 0 || formationSlots.length === 0) {
    return { lineup: [], totalScore: 0 };
  }

  // DP state space is O(n * 2^slots); guard against exponential blowup
  if (formationSlots.length > 20) {
    console.warn(
      `[hattrick-lineup] Formation has ${formationSlots.length} slots; ` +
      'optimizer is limited to 20. Falling back to greedy assignment.'
    );
    return optimizeLineupGreedy(availablePlayers, formationSlots, context);
  }

  // DP over a bitmask of filled slots. Each state is an immutable linked node
  // recording which player filled which slot - no per-improvement lineup-array
  // copy; the final assignment is reconstructed by walking the parent pointers.
  interface OptimizerState {
    score: number;
    playerIndex: number;
    slotIndex: number;
    order: PlayerOrder;
    parent: OptimizerState | null;
  }
  const stateCount = 1 << formationSlots.length;
  const candidateMatrix = availablePlayers.map((player) =>
    formationSlots.map((slot) => getBestOrderForPosition(player, slot.position, context))
  );
  let states: Array<OptimizerState | undefined> = new Array(stateCount);
  states[0] = { score: 0, playerIndex: -1, slotIndex: -1, order: 'normal', parent: null };

  for (let playerIndex = 0; playerIndex < availablePlayers.length; playerIndex++) {
    const nextStates = states.slice();

    for (let mask = 0; mask < stateCount; mask++) {
      const state = states[mask];
      if (!state) continue;

      formationSlots.forEach((slot, slotIndex) => {
        const slotBit = 1 << slotIndex;
        if ((mask & slotBit) !== 0) return;

        const { order, score } = candidateMatrix[playerIndex][slotIndex];
        const nextMask = mask | slotBit;
        const candidateScore = state.score + score;
        if (!nextStates[nextMask] || candidateScore > nextStates[nextMask]!.score) {
          nextStates[nextMask] = { score: candidateScore, playerIndex, slotIndex, order, parent: state };
        }
      });
    }

    states = nextStates;
  }

  const targetSize = Math.min(availablePlayers.length, formationSlots.length);
  let bestState: OptimizerState | undefined;
  for (let mask = 0; mask < stateCount; mask++) {
    if (bitCount(mask) !== targetSize) continue;
    const state = states[mask];
    if (!state) continue;
    if (!bestState || state.score > bestState.score) bestState = state;
  }

  if (!bestState) return { lineup: [], totalScore: 0 };

  const assigned: Array<{ playerIndex: number; slotIndex: number; order: PlayerOrder }> = [];
  for (let node: OptimizerState | null = bestState; node && node.parent; node = node.parent) {
    assigned.push({ playerIndex: node.playerIndex, slotIndex: node.slotIndex, order: node.order });
  }

  const positionOrder = new Map(formationSlots.map((slot, index) => [slot.position, index]));
  const lineup = assigned
    .map(({ playerIndex, slotIndex, order }) => ({
      playerId: availablePlayers[playerIndex].id,
      position: formationSlots[slotIndex].position,
      order,
    }))
    .sort((a, b) => (positionOrder.get(a.position) ?? 0) - (positionOrder.get(b.position) ?? 0));

  return { lineup, totalScore: bestState.score };
}

function bitCount(mask: number): number {
  let count = 0;
  for (let m = mask; m > 0; m >>>= 1) count += m & 1;
  return count;
}

/** Greedy fallback for formations with >20 slots (avoids exponential DP) */
function optimizeLineupGreedy(
  availablePlayers: Player[],
  formationSlots: { position: Position }[],
  context: RatingContext = {}
): OptimizeResult {
  const used = new Set<string>();
  const lineup: LineupPlayer[] = [];
  let totalScore = 0;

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
      totalScore += best.score;
    }
  }

  return { lineup, totalScore };
}

export type OptimizationObjective =
  | 'balanced'
  | 'maxWin'
  | 'maxMidfield'
  | 'maxDefense'
  | 'maxAttack';

export interface ObjectiveOptimizeOptions {
  objective: OptimizationObjective;
  context?: RatingContext;
  opponentRatings?: TeamRatings;
  homeAdvantage?: number;
}

/**
 * Objective-based lineup optimizer.
 * - 'balanced' uses the exact global DP assignment over positional suitability.
 * - Sector/win objectives ('maxMidfield', 'maxDefense', 'maxAttack', 'maxWin')
 *   seed from the global DP lineup and run fast team-level hill climbing
 *   (order refinement, pairwise swaps, and bench substitutions) directly
 *   evaluating calculateTeamRatings -> calculateEffectiveTeamRatings -> objective.
 */
export function optimizeLineupByObjective(
  players: Player[],
  formationSlots: { position: Position }[],
  options: ObjectiveOptimizeOptions
): LineupPlayer[] {
  const {
    objective,
    context = {},
    opponentRatings,
    homeAdvantage = DEFAULT_HOME_ADVANTAGE,
  } = options;

  const initial = optimizeLineup(players, formationSlots, context);
  if (objective === 'balanced' || initial.length === 0) {
    return initial;
  }

  const availablePlayers = players.filter((p) => p.injuryLevel <= 0 && p.cards < 2);
  const tactic = context.tacticType ?? 'normal';
  const playStyle = context.playStyle ?? 'neutral';

  const evaluate = (lineup: LineupPlayer[]): number => {
    const base = calculateTeamRatings(players, lineup);
    const { ratings } = calculateEffectiveTeamRatings(base, tactic, playStyle);
    const totalDef = ratings.rightDefense + ratings.centralDefense + ratings.leftDefense;
    const totalAtt = ratings.rightAttack + ratings.centralAttack + ratings.leftAttack;
    const hatTieBreaker = (ratings.midfield * 3 + totalDef + totalAtt) * 1e-4;

    if (objective === 'maxMidfield') {
      return ratings.midfield + hatTieBreaker;
    }
    if (objective === 'maxDefense') {
      return totalDef + hatTieBreaker;
    }
    if (objective === 'maxAttack') {
      return totalAtt + hatTieBreaker;
    }
    if (objective === 'maxWin' && opponentRatings) {
      const pred = calculateMatchPrediction(ratings, opponentRatings, homeAdvantage);
      return pred.homeWinProbability + pred.drawProbability * 0.15 + hatTieBreaker;
    }
    return ratings.midfield * 3 + totalDef + totalAtt;
  };

  let bestLineup = initial.map((lp) => ({ ...lp }));
  let bestScore = evaluate(bestLineup);

  const MAX_PASSES = 4;
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let improved = false;

    // 1. Order refinement for each slot
    for (let i = 0; i < bestLineup.length; i++) {
      const slot = bestLineup[i];
      const validOrders = getValidOrdersForPosition(slot.position);
      for (const order of validOrders) {
        if (order === slot.order) continue;
        const candidate = bestLineup.map((lp, idx) => (idx === i ? { ...lp, order } : lp));
        const score = evaluate(candidate);
        if (score > bestScore + 1e-9) {
          bestLineup = candidate;
          bestScore = score;
          improved = true;
        }
      }
    }

    // 2. Pairwise swaps between on-field players
    for (let i = 0; i < bestLineup.length; i++) {
      for (let j = i + 1; j < bestLineup.length; j++) {
        const ordersI = getValidOrdersForPosition(bestLineup[i].position);
        const ordersJ = getValidOrdersForPosition(bestLineup[j].position);
        const swappedBase = bestLineup.map((lp, idx) => {
          if (idx === i) return { ...lp, playerId: bestLineup[j].playerId, order: ordersI[0] };
          if (idx === j) return { ...lp, playerId: bestLineup[i].playerId, order: ordersJ[0] };
          return lp;
        });
        const score = evaluate(swappedBase);
        if (score > bestScore + 1e-9) {
          bestLineup = swappedBase;
          bestScore = score;
          improved = true;
        }
      }
    }

    // 3. Bench substitutions
    const onFieldIds = new Set(bestLineup.map((lp) => lp.playerId));
    const bench = availablePlayers.filter((p) => !onFieldIds.has(p.id));
    for (let i = 0; i < bestLineup.length; i++) {
      const validOrders = getValidOrdersForPosition(bestLineup[i].position);
      for (const sub of bench) {
        if (onFieldIds.has(sub.id)) continue;
        for (const order of validOrders) {
          const candidate = bestLineup.map((lp, idx) =>
            idx === i ? { ...lp, playerId: sub.id, order } : lp
          );
          const score = evaluate(candidate);
          if (score > bestScore + 1e-9) {
            onFieldIds.delete(bestLineup[i].playerId);
            onFieldIds.add(sub.id);
            bestLineup = candidate;
            bestScore = score;
            improved = true;
          }
        }
      }
    }

    if (!improved) break;
  }

  return bestLineup;
}

// Rank formations by the best possible positional fit of the currently available squad.
export function rankFormationsForPlayers(
  players: Player[],
  formations: Formation[],
  context: RatingContext = {}
): FormationRecommendation[] {
  return formations
    .map((formation) => {
      const { lineup, totalScore } = optimizeLineupDetailed(players, formation.slots, context);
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
