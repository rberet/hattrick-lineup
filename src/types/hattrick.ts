// Hattrick skill levels (0-20, with sub-levels)
export type SkillLevel = number;

export interface PlayerSkills {
  stamina: SkillLevel;
  keeper: SkillLevel;
  defending: SkillLevel;
  playmaking: SkillLevel;
  winger: SkillLevel;
  passing: SkillLevel;
  scoring: SkillLevel;
  setPieces: SkillLevel;
}

export type Specialty = 
  | 'none'
  | 'technical'
  | 'quick'
  | 'powerful'
  | 'unpredictable'
  | 'head'
  | 'regainer'
  | 'support';

// The 19 known Hattrick position-rating keys produced by CSV/CHPP imports.
export const IMPORTED_RATING_KEYS = [
  'GK',
  'CD', 'CD_O', 'CD_TW',
  'WB', 'WB_O', 'WB_D', 'WB_TM',
  'IM', 'IM_O', 'IM_D', 'IM_TW',
  'W', 'W_O', 'W_D', 'W_TM',
  'FW', 'FW_D', 'FW_TW',
] as const;
export type ImportedRatingKey = (typeof IMPORTED_RATING_KEYS)[number];

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  nickname?: string;
  age: number;
  ageDays: number;
  tsi: number;
  salary: number;
  form: SkillLevel;
  experience: SkillLevel;
  leadership: SkillLevel;
  loyalty: SkillLevel;
  motherClubBonus: boolean;
  skills: PlayerSkills;
  specialty: Specialty;
  injuryLevel: number; // -1 = healthy, 0 = bruised (playable), >0 = weeks injured (unavailable)
  cards: number; // 0 = none, 1 = yellow, 2 = suspended
  transferListed: boolean;
  nationalTeamId?: number;
  // Extended attributes from CSV import
  nationality?: string;
  shirtNumber?: number;
  coach?: string;
  isCoach?: boolean;
  weeksInClub?: number;
  lastMatchDate?: string;
  lastMatchRating?: number;
  lastMatchPosition?: string;
  category?: string;
  agreeability?: string;
  aggressiveness?: string;
  honesty?: string;
  positionRatings?: Partial<Record<ImportedRatingKey, number>>; // e.g. "CD": 4.5, "IM_TW": 3.2
}

// Field positions
export type Position = 
  | 'keeper'
  | 'rightBack'
  | 'rightCentralDefender'
  | 'centralDefender'
  | 'leftCentralDefender'
  | 'leftBack'
  | 'rightWinger'
  | 'rightInnerMidfield'
  | 'innerMidfield'
  | 'leftInnerMidfield'
  | 'leftWinger'
  | 'rightForward'
  | 'centralForward'
  | 'leftForward';

// Player behavior/order
export type PlayerOrder = 
  | 'normal'
  | 'offensive'
  | 'defensive'
  | 'towardsMiddle'
  | 'towardsWing';

export interface LineupPlayer {
  playerId: string;
  position: Position;
  order: PlayerOrder;
}

export interface MatchInfo {
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
  matchTime: string;
  matchId?: string;
}

export type PlayStyle = 'defensive' | 'neutral' | 'offensive';

export type MatchAttitude = 'pic' | 'normal' | 'mots';

export type MatchLocation = 'home' | 'away' | 'awayDerby';

export interface MatchContext {
  /** Team Spirit (0..10, 4.5 = Composed baseline) */
  teamSpirit: number;
  /** Team Confidence (0..10, 4.5 = Decent baseline) */
  confidence: number;
  /** Match attitude: Play It Cool, Normal, or Match of the Season */
  attitude: MatchAttitude;
  /** Match venue: Home, Away, or Away Derby */
  location: MatchLocation;
}

export const DEFAULT_MATCH_CONTEXT: MatchContext = {
  teamSpirit: 4.5,
  confidence: 4.5,
  attitude: 'normal',
  location: 'away',
};

export interface Lineup {
  id: string;
  name: string;
  formation: string;
  players: LineupPlayer[];
  captain?: string;
  setPiecesTaker?: string;
  penalties?: string;
  // Reserve category -> player id overrides chosen by the user
  reserves?: Record<string, string>;
  tacticType: TacticType;
  tacticSkill: number;
  playStyle?: PlayStyle;
  matchInfo?: MatchInfo;
  createdAt: string;
}

export type TacticType = 
  | 'normal'
  | 'pressing'
  | 'counterAttacks'
  | 'attackInTheMiddle'
  | 'attackOnWings'
  | 'playCreatively'
  | 'longShots';

// Formation definitions
export interface FormationSlot {
  position: Position;
  x: number; // percentage
  y: number; // percentage
  label: string;
}

export interface Formation {
  id: string;
  name: string;
  slots: FormationSlot[];
}

// Team ratings
export interface TeamRatings {
  midfield: number;
  rightDefense: number;
  centralDefense: number;
  leftDefense: number;
  rightAttack: number;
  centralAttack: number;
  leftAttack: number;
}

// Match simulation
export interface MatchPrediction {
  homeRatings: TeamRatings;
  awayRatings: TeamRatings;
  homePossession: number;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  homeWinProbability: number;
  drawProbability: number;
  awayWinProbability: number;
}

// CHPP XML data structures
export interface CHPPPlayer {
  PlayerID: number;
  FirstName: string;
  LastName: string;
  NickName?: string;
  Age: number;
  AgeDays: number;
  TSI: number;
  Salary: number;
  PlayerForm: number;
  Experience: number;
  Leadership: number;
  Loyalty: number;
  MotherClubBonus: boolean;
  StaminaSkill: number;
  KeeperSkill: number;
  DefenderSkill: number;
  PlaymakerSkill: number;
  WingerSkill: number;
  PassingSkill: number;
  ScorerSkill: number;
  SetPiecesSkill: number;
  Specialty: number;
  InjuryLevel?: number;
  Cards: number;
  TransferListed: boolean;
  NationalTeamID?: number;
}
