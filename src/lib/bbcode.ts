import { Player, Lineup, LineupPlayer, Position, PlayerOrder, MatchInfo } from '@/types/hattrick';
import { getFormationById } from './formations';

// Hattrick-style position codes (based on the example BBCode format)
export const HATTRICK_POSITION_CODES: Record<Position, string> = {
  keeper: 'GK',
  rightBack: 'WB',
  rightCentralDefender: 'CD',
  centralDefender: 'CD',
  leftCentralDefender: 'CD',
  leftBack: 'WB',
  rightWinger: 'W',
  rightInnerMidfield: 'IM',
  innerMidfield: 'IM',
  leftInnerMidfield: 'IM',
  leftWinger: 'W',
  rightForward: 'FW',
  centralForward: 'FW',
  leftForward: 'FW',
};

// Position codes with side prefix for BBCode display
export const HATTRICK_POSITION_CODES_WITH_SIDE: Record<Position, string> = {
  keeper: 'GK',
  rightBack: 'RB',
  rightCentralDefender: 'RCD',
  centralDefender: 'CD',
  leftCentralDefender: 'LCD',
  leftBack: 'LB',
  rightWinger: 'RW',
  rightInnerMidfield: 'RIM',
  innerMidfield: 'IM',
  leftInnerMidfield: 'LIM',
  leftWinger: 'LW',
  rightForward: 'RF',
  centralForward: 'CF',
  leftForward: 'LF',
};

// Full position names for tooltips/hover
export const HATTRICK_POSITION_NAMES: Record<Position, string> = {
  keeper: 'Goalkeeper',
  rightBack: 'Right Wing Back',
  rightCentralDefender: 'Right Central Defender',
  centralDefender: 'Central Defender',
  leftCentralDefender: 'Left Central Defender',
  leftBack: 'Left Wing Back',
  rightWinger: 'Right Winger',
  rightInnerMidfield: 'Right Inner Midfielder',
  innerMidfield: 'Inner Midfielder',
  leftInnerMidfield: 'Left Inner Midfielder',
  leftWinger: 'Left Winger',
  rightForward: 'Right Forward',
  centralForward: 'Central Forward',
  leftForward: 'Left Forward',
};

// Order suffixes for position codes
export const ORDER_SUFFIXES: Record<PlayerOrder, string> = {
  normal: '',
  offensive: 'O',
  defensive: 'D',
  towardsMiddle: 'TM',
  towardsWing: 'TW',
};

// Order symbols for display
export const ORDER_SYMBOLS: Record<PlayerOrder, string> = {
  normal: '',
  offensive: ' ▲',
  defensive: ' ▼',
  towardsMiddle: ' →',
  towardsWing: ' ←',
};

// Specialty translations (can be customized)
export const SPECIALTY_NAMES: Record<string, string> = {
  none: '',
  technical: 'Technical',
  quick: 'Quick',
  powerful: 'Powerful',
  unpredictable: 'Unpredictable',
  head: 'Head',
  regainer: 'Regainer',
  support: 'Support',
};

// Reserve position categories
export const RESERVE_CATEGORIES = [
  { key: 'goalkeeper', label: 'Goalkeeper', positions: ['keeper'] },
  { key: 'defender', label: 'Defender', positions: ['rightCentralDefender', 'centralDefender', 'leftCentralDefender'] },
  { key: 'wingback', label: 'Wing Back', positions: ['rightBack', 'leftBack'] },
  { key: 'midfielder', label: 'Midfielder', positions: ['rightInnerMidfield', 'innerMidfield', 'leftInnerMidfield'] },
  { key: 'forward', label: 'Forward', positions: ['rightForward', 'centralForward', 'leftForward'] },
  { key: 'winger', label: 'Winger', positions: ['rightWinger', 'leftWinger'] },
  { key: 'extra', label: 'Extra', positions: [] },
];


export interface CopyLineupOptions {
  includeMatchHeader: boolean;
  includeReserves: boolean;
  includeCaptainAndSetPieces: boolean;
  matchInfo?: MatchInfo;
}

function getPlayerDisplay(
  player: Player | undefined,
  position: Position,
  order: PlayerOrder = 'normal'
): string {
  if (!player) return '-';

  const posCode = HATTRICK_POSITION_CODES_WITH_SIDE[position];
  const orderSuffix = ORDER_SUFFIXES[order];
  const orderSymbol = ORDER_SYMBOLS[order];
  const fullPosCode = posCode + orderSuffix;

  const displayName = player.nickname
    ? `${player.firstName.charAt(0)}. ${player.lastName} (${player.nickname})`
    : `${player.firstName.charAt(0)}. ${player.lastName}`;

  const playerIdTag = player.id ? `\n[playerid=${player.id}]` : '';
  const specialtyTag = player.specialty && player.specialty !== 'none'
    ? `\n[i]${SPECIALTY_NAMES[player.specialty]}[/i]`
    : '';

  return `[b]${fullPosCode}[/b]${orderSymbol}\n${displayName}${playerIdTag}${specialtyTag}`;
}

function getPlayerAtPosition(
  players: Player[],
  lineupPlayers: LineupPlayer[],
  position: Position
): { player: Player | undefined; order: PlayerOrder } {
  const lineupPlayer = lineupPlayers.find((lp) => lp.position === position);
  if (!lineupPlayer) return { player: undefined, order: 'normal' };
  const player = players.find((p) => p.id === lineupPlayer.playerId);
  return { player, order: lineupPlayer.order };
}

export function generateLineupBBCode(
  players: Player[],
  lineup: Lineup,
  options: CopyLineupOptions = {
    includeMatchHeader: true,
    includeReserves: true,
    includeCaptainAndSetPieces: true,
  }
): string {
  const formation = getFormationById(lineup.formation);
  if (!formation) return '';

  const lineupPlayers = lineup.players;
  const usedPlayerIds = new Set(lineupPlayers.map((lp) => lp.playerId));
  const reservePlayers = players.filter((p) => !usedPlayerIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2);

  let bbcode = '';

  // Match header
  if (options.includeMatchHeader && options.matchInfo) {
    const { homeTeam, awayTeam, matchDate, matchTime, matchId } = options.matchInfo;
    const matchIdTag = matchId ? ` [matchid=${matchId}]` : '';
    bbcode += `[table][tr][th colspan=5]${homeTeam} - ${awayTeam} (${matchDate} ${matchTime})${matchIdTag}[/th][/tr]`;
  } else {
    bbcode += `[table][tr][th colspan=5]${lineup.name}[/th][/tr]`;
  }

  // Determine formation layout based on actual formation
  // We'll organize by rows: GK, Defenders, Midfielders, Forwards
  const positionRows = getFormationRows(formation.slots.map(s => s.position));

  // GK Row
  const gkData = getPlayerAtPosition(players, lineupPlayers, 'keeper');
  bbcode += `[tr][th][/th][th][/th][td align=center]${getPlayerDisplay(gkData.player, 'keeper', gkData.order)}\n[/td][th][/th][th][/th][/tr]`;

  // Defender row
  if (positionRows.defenders.length > 0) {
    bbcode += '[tr]';
    const defCells = createRowCells(players, lineupPlayers, positionRows.defenders, 5);
    bbcode += defCells;
    bbcode += '[/tr]';
  }

  // Midfielder row
  if (positionRows.midfielders.length > 0) {
    bbcode += '[tr]';
    const midCells = createRowCells(players, lineupPlayers, positionRows.midfielders, 5);
    bbcode += midCells;
    bbcode += '[/tr]';
  }

  // Forward row
  if (positionRows.forwards.length > 0) {
    bbcode += '[tr]';
    const fwdCells = createRowCells(players, lineupPlayers, positionRows.forwards, 5);
    bbcode += fwdCells;
    bbcode += '[/tr]';
  }

  bbcode += '[/table]';

  // Reserves table
  if (options.includeReserves) {
    bbcode += '\n\n' + generateReservesBBCode(reservePlayers);
  }

  // Captain and Set Pieces
  if (options.includeCaptainAndSetPieces) {
    const captain = lineup.captain ? players.find((p) => p.id === lineup.captain) : undefined;
    const setPiecesTaker = lineup.setPiecesTaker ? players.find((p) => p.id === lineup.setPiecesTaker) : undefined;

    bbcode += '\n\n[table][tr][th]Captain[/th][th]Set Pieces[/th][/tr]';
    bbcode += `[tr][td align=center]${captain ? `${captain.firstName.charAt(0)}. ${captain.lastName}` : '-'}[/td]`;
    bbcode += `[td align=center]${setPiecesTaker ? `${setPiecesTaker.firstName.charAt(0)}. ${setPiecesTaker.lastName}` : '-'}[/td][/tr]`;
    bbcode += '[/table]';
  }

  return bbcode;
}

interface FormationRows {
  defenders: Position[];
  midfielders: Position[];
  forwards: Position[];
}

function getFormationRows(positions: Position[]): FormationRows {
  const defenders: Position[] = [];
  const midfielders: Position[] = [];
  const forwards: Position[] = [];

  // Define position order from right to left for each row
  const defenderOrder: Position[] = ['rightBack', 'rightCentralDefender', 'centralDefender', 'leftCentralDefender', 'leftBack'];
  const midfielderOrder: Position[] = ['rightWinger', 'rightInnerMidfield', 'innerMidfield', 'leftInnerMidfield', 'leftWinger'];
  const forwardOrder: Position[] = ['rightForward', 'centralForward', 'leftForward'];

  for (const pos of defenderOrder) {
    if (positions.includes(pos)) defenders.push(pos);
  }
  for (const pos of midfielderOrder) {
    if (positions.includes(pos)) midfielders.push(pos);
  }
  for (const pos of forwardOrder) {
    if (positions.includes(pos)) forwards.push(pos);
  }

  return { defenders, midfielders, forwards };
}

function createRowCells(
  players: Player[],
  lineupPlayers: LineupPlayer[],
  positions: Position[],
  totalCells: number
): string {
  let cells = '';
  const posCount = positions.length;

  if (posCount === 0) {
    for (let i = 0; i < totalCells; i++) {
      cells += '[th][/th]';
    }
    return cells;
  }

  // Distribute positions across cells based on count
  if (posCount === 5) {
    // Full row
    for (const pos of positions) {
      const data = getPlayerAtPosition(players, lineupPlayers, pos);
      cells += `[td align=center]${getPlayerDisplay(data.player, pos, data.order)}\n[/td]`;
    }
  } else if (posCount === 4) {
    // 4 positions - distribute evenly
    cells += '[th][/th]';
    for (const pos of positions) {
      const data = getPlayerAtPosition(players, lineupPlayers, pos);
      cells += `[td align=center]${getPlayerDisplay(data.player, pos, data.order)}\n[/td]`;
    }
  } else if (posCount === 3) {
    // 3 positions - center them
    cells += '[th][/th]';
    for (const pos of positions) {
      const data = getPlayerAtPosition(players, lineupPlayers, pos);
      cells += `[td align=center]${getPlayerDisplay(data.player, pos, data.order)}\n[/td]`;
    }
    cells += '[th][/th]';
  } else if (posCount === 2) {
    // 2 positions
    cells += '[th][/th]';
    const data1 = getPlayerAtPosition(players, lineupPlayers, positions[0]);
    cells += `[td align=center]${getPlayerDisplay(data1.player, positions[0], data1.order)}\n[/td]`;
    cells += '[td align=center]-[/td]';
    const data2 = getPlayerAtPosition(players, lineupPlayers, positions[1]);
    cells += `[td align=center]${getPlayerDisplay(data2.player, positions[1], data2.order)}\n[/td]`;
    cells += '[th][/th]';
  } else if (posCount === 1) {
    // 1 position - center it
    cells += '[th][/th][th][/th]';
    const data = getPlayerAtPosition(players, lineupPlayers, positions[0]);
    cells += `[td align=center]${getPlayerDisplay(data.player, positions[0], data.order)}\n[/td]`;
    cells += '[th][/th][th][/th]';
  }

  return cells;
}

function getBestPositionForPlayer(player: Player): string {
  // Determine best position based on skills
  const skills = player.skills;
  
  if (skills.keeper >= 5 && skills.keeper >= Math.max(skills.defending, skills.playmaking, skills.winger, skills.scoring)) {
    return 'Goalkeeper';
  }
  if (skills.defending >= 5 && skills.defending >= Math.max(skills.playmaking, skills.winger, skills.scoring)) {
    if (skills.winger >= skills.playmaking) return 'Wing Back';
    return 'Defender';
  }
  if (skills.winger >= 5 && skills.winger >= Math.max(skills.playmaking, skills.scoring)) {
    return 'Winger';
  }
  if (skills.playmaking >= 5 && skills.playmaking >= skills.scoring) {
    return 'Midfielder';
  }
  if (skills.scoring >= 5) {
    return 'Forward';
  }
  
  // Fallback - find highest skill
  const maxSkill = Math.max(skills.keeper, skills.defending, skills.playmaking, skills.winger, skills.scoring);
  if (maxSkill === skills.keeper) return 'Goalkeeper';
  if (maxSkill === skills.defending) return 'Defender';
  if (maxSkill === skills.winger) return 'Winger';
  if (maxSkill === skills.playmaking) return 'Midfielder';
  return 'Forward';
}

function generateReservesBBCode(reservePlayers: Player[]): string {
  // Group reserves by their best position
  const grouped: Record<string, Player[]> = {
    'Goalkeeper': [],
    'Defender': [],
    'Wing Back': [],
    'Midfielder': [],
    'Forward': [],
    'Winger': [],
  };

  for (const player of reservePlayers) {
    const bestPos = getBestPositionForPlayer(player);
    if (grouped[bestPos]) {
      grouped[bestPos].push(player);
    }
  }

  // Build reserves table
  let bbcode = '[table][tr][th align=center colspan=6]Reserves[/th][/tr]';
  
  // Header row with position names
  bbcode += '[tr]';
  bbcode += '[th align=center]Goalkeeper[/th]';
  bbcode += '[th align=center]Defender[/th]';
  bbcode += '[th align=center]Wing Back[/th]';
  bbcode += '[th align=center]Midfielder[/th]';
  bbcode += '[th align=center]Forward[/th]';
  bbcode += '[th align=center]Winger[/th]';
  bbcode += '[/tr]';

  // Find max rows needed
  const maxRows = Math.max(
    grouped['Goalkeeper'].length,
    grouped['Defender'].length,
    grouped['Wing Back'].length,
    grouped['Midfielder'].length,
    grouped['Forward'].length,
    grouped['Winger'].length,
    2 // minimum 2 rows
  );

  for (let i = 0; i < maxRows; i++) {
    bbcode += '[tr]';
    for (const cat of ['Goalkeeper', 'Defender', 'Wing Back', 'Midfielder', 'Forward', 'Winger']) {
      const player = grouped[cat][i];
      if (player) {
        const displayName = `${player.firstName.charAt(0)}. ${player.lastName}`;
        const playerIdTag = player.id ? `\n[playerid=${player.id}]` : '';
        bbcode += `[td align=center]${displayName}${playerIdTag}\n[/td]`;
      } else {
        bbcode += '[td align=center]-[/td]';
      }
    }
    bbcode += '[/tr]';
  }

  bbcode += '[/table]';
  return bbcode;
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}
