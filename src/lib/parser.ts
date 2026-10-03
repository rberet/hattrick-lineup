import { Player, CHPPPlayer, Specialty, ImportedRatingKey } from '@/types/hattrick';

// Map CHPP specialty numbers to Specialty types
const SPECIALTY_MAP: Record<number, Specialty> = {
  0: 'none',
  1: 'technical',
  2: 'quick',
  3: 'powerful',
  4: 'unpredictable',
  5: 'head',
  6: 'regainer',
  8: 'support',
};

// Parse CHPP XML player data
export function parseCHPPPlayer(chppPlayer: CHPPPlayer): Player {
  return {
    id: chppPlayer.PlayerID?.toString() || crypto.randomUUID(),
    firstName: chppPlayer.FirstName || '',
    lastName: chppPlayer.LastName || '',
    nickname: chppPlayer.NickName || undefined,
    age: chppPlayer.Age || 17,
    ageDays: chppPlayer.AgeDays || 0,
    tsi: chppPlayer.TSI || 0,
    salary: chppPlayer.Salary || 0,
    form: chppPlayer.PlayerForm || 5,
    experience: chppPlayer.Experience || 0,
    leadership: chppPlayer.Leadership || 0,
    loyalty: chppPlayer.Loyalty || 0,
    motherClubBonus: chppPlayer.MotherClubBonus || false,
    skills: {
      stamina: chppPlayer.StaminaSkill || 0,
      keeper: chppPlayer.KeeperSkill || 0,
      defending: chppPlayer.DefenderSkill || 0,
      playmaking: chppPlayer.PlaymakerSkill || 0,
      winger: chppPlayer.WingerSkill || 0,
      passing: chppPlayer.PassingSkill || 0,
      scoring: chppPlayer.ScorerSkill || 0,
      setPieces: chppPlayer.SetPiecesSkill || 0,
    },
    specialty: SPECIALTY_MAP[chppPlayer.Specialty || 0] || 'none',
    injuryLevel: chppPlayer.InjuryLevel ?? -1,
    cards: chppPlayer.Cards || 0,
    transferListed: chppPlayer.TransferListed || false,
    nationalTeamId: chppPlayer.NationalTeamID,
  };
}

// Parse XML string to extract player data
export function parseHattrickXML(xmlString: string): Player[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'text/xml');
  
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Invalid XML format');
  }
  
  const players: Player[] = [];
  const playerNodes = doc.querySelectorAll('Player');
  
  playerNodes.forEach((playerNode) => {
    const getTextContent = (selector: string): string => {
      return playerNode.querySelector(selector)?.textContent || '';
    };
    
    const getNumber = (selector: string): number => {
      const value = getTextContent(selector);
      return value ? parseInt(value, 10) : 0;
    };

    // Missing numeric tag → undefined (caller applies the sensible default,
    // e.g. InjuryLevel defaults to -1 = healthy, not 0 = bruised)
    const getOptionalNumber = (selector: string): number | undefined => {
      const value = getTextContent(selector);
      return value ? parseInt(value, 10) : undefined;
    };
    
    const getBool = (selector: string): boolean => {
      const value = getTextContent(selector);
      return value.toLowerCase() === 'true' || value === '1';
    };
    
    const chppPlayer: CHPPPlayer = {
      PlayerID: getNumber('PlayerID'),
      FirstName: getTextContent('FirstName'),
      LastName: getTextContent('LastName'),
      NickName: getTextContent('NickName') || undefined,
      Age: getNumber('Age'),
      AgeDays: getNumber('AgeDays'),
      TSI: getNumber('TSI'),
      Salary: getNumber('Salary'),
      PlayerForm: getNumber('PlayerForm'),
      Experience: getNumber('Experience'),
      Leadership: getNumber('Leadership'),
      Loyalty: getNumber('Loyalty'),
      MotherClubBonus: getBool('MotherClubBonus'),
      StaminaSkill: getNumber('StaminaSkill'),
      KeeperSkill: getNumber('KeeperSkill'),
      DefenderSkill: getNumber('DefenderSkill'),
      PlaymakerSkill: getNumber('PlaymakerSkill'),
      WingerSkill: getNumber('WingerSkill'),
      PassingSkill: getNumber('PassingSkill'),
      ScorerSkill: getNumber('ScorerSkill'),
      SetPiecesSkill: getNumber('SetPiecesSkill'),
      Specialty: getNumber('Specialty'),
      InjuryLevel: getOptionalNumber('InjuryLevel'),
      Cards: getNumber('Cards'),
      TransferListed: getBool('TransferListed'),
      NationalTeamID: getNumber('NationalTeamID') || undefined,
    };
    
    players.push(parseCHPPPlayer(chppPlayer));
  });
  
  return players;
}

// Parse JSON data (from various HT tools)
export function parseHattrickJSON(jsonData: unknown): Player[] {
  if (!jsonData) {
    throw new Error('No data provided');
  }
  
  // Handle array of players directly
  if (Array.isArray(jsonData)) {
    return jsonData.map((item) => parsePlayerObject(item));
  }
  
  // Handle object with Players array
  if (typeof jsonData === 'object' && jsonData !== null) {
    const obj = jsonData as Record<string, unknown>;
    
    if ('Players' in obj && Array.isArray(obj.Players)) {
      return obj.Players.map((item: unknown) => parsePlayerObject(item));
    }
    
    if ('players' in obj && Array.isArray(obj.players)) {
      return obj.players.map((item: unknown) => parsePlayerObject(item));
    }
    
    // Single player object
    return [parsePlayerObject(obj)];
  }
  
  throw new Error('Unsupported data format');
}

// Parse a single player object with flexible field names
function parsePlayerObject(obj: unknown): Player {
  if (typeof obj !== 'object' || obj === null) {
    throw new Error('Invalid player data');
  }
  
  const data = obj as Record<string, unknown>;
  const nestedSkills =
    typeof data.skills === 'object' && data.skills !== null
      ? data.skills as Record<string, unknown>
      : {};
  
  // Helper to get value with multiple possible keys
  const getValue = (keys: string[], defaultValue: unknown = ''): unknown => {
    for (const key of keys) {
      if (key in data && data[key] !== undefined) {
        return data[key];
      }
    }
    return defaultValue;
  };
  
  const getNumber = (keys: string[], defaultValue = 0): number => {
    const value = getValue(keys, defaultValue);
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return parseInt(value, 10) || defaultValue;
    return defaultValue;
  };
  
  const getString = (keys: string[], defaultValue = ''): string => {
    const value = getValue(keys, defaultValue);
    return String(value);
  };
  
  const getBool = (keys: string[], defaultValue = false): boolean => {
    const value = getValue(keys, defaultValue);
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true' || value === '1';
    if (typeof value === 'number') return value === 1;
    return defaultValue;
  };

  const getOptionalNumber = (keys: string[]): number | undefined => {
    const value = getValue(keys, undefined);
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number.parseFloat(value.replace(',', '.'));
      return Number.isNaN(parsed) ? undefined : parsed;
    }
    return undefined;
  };

  const getSkill = (keys: string[], nestedKey: string): number => {
    let directValue: unknown;
    for (const key of keys) {
      if (key in data && data[key] !== undefined) {
        directValue = data[key];
        break;
      }
    }
    const value = directValue === undefined ? nestedSkills[nestedKey] : directValue;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const parsed = Number.parseInt(value, 10);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };
  
  const specialtyRaw = getValue(['Specialty', 'specialty'], 0);
  const specialty = typeof specialtyRaw === 'string'
    ? SPECIALTY_MAPPINGS[specialtyRaw.toLowerCase()] || 'none'
    : SPECIALTY_MAP[typeof specialtyRaw === 'number' ? specialtyRaw : 0] || 'none';

  const rawPositionRatings = data.positionRatings;
  const positionRatings: Partial<Record<ImportedRatingKey, number>> | undefined =
    typeof rawPositionRatings === 'object' && rawPositionRatings !== null
      ? (Object.fromEntries(
          Object.entries(rawPositionRatings).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === 'number' && Number.isFinite(entry[1])
          )
        ) as Partial<Record<ImportedRatingKey, number>>)
      : undefined;
  
  return {
    id: getString(['PlayerID', 'playerId', 'id'], crypto.randomUUID()),
    firstName: getString(['FirstName', 'firstName', 'first_name']),
    lastName: getString(['LastName', 'lastName', 'last_name']),
    nickname: getString(['NickName', 'nickName', 'nickname']) || undefined,
    age: getNumber(['Age', 'age'], 17),
    ageDays: getNumber(['AgeDays', 'ageDays', 'age_days'], 0),
    tsi: getNumber(['TSI', 'tsi'], 0),
    salary: getNumber(['Salary', 'salary'], 0),
    form: getNumber(['PlayerForm', 'playerForm', 'form'], 5),
    experience: getNumber(['Experience', 'experience'], 0),
    leadership: getNumber(['Leadership', 'leadership'], 0),
    loyalty: getNumber(['Loyalty', 'loyalty'], 0),
    motherClubBonus: getBool(['MotherClubBonus', 'motherClubBonus', 'mother_club_bonus']),
    skills: {
      stamina: getSkill(['StaminaSkill', 'staminaSkill', 'stamina'], 'stamina'),
      keeper: getSkill(['KeeperSkill', 'keeperSkill', 'keeper'], 'keeper'),
      defending: getSkill(['DefenderSkill', 'defenderSkill', 'defending', 'defence'], 'defending'),
      playmaking: getSkill(['PlaymakerSkill', 'playmakerSkill', 'playmaking'], 'playmaking'),
      winger: getSkill(['WingerSkill', 'wingerSkill', 'winger'], 'winger'),
      passing: getSkill(['PassingSkill', 'passingSkill', 'passing'], 'passing'),
      scoring: getSkill(['ScorerSkill', 'scorerSkill', 'scoring'], 'scoring'),
      setPieces: getSkill(['SetPiecesSkill', 'setPiecesSkill', 'setPieces', 'set_pieces'], 'setPieces'),
    },
    specialty,
    injuryLevel: getNumber(['InjuryLevel', 'injuryLevel', 'injury'], -1),
    cards: getNumber(['Cards', 'cards'], 0),
    transferListed: getBool(['TransferListed', 'transferListed', 'transfer_listed']),
    nationalTeamId: getNumber(['NationalTeamID', 'nationalTeamId'], 0) || undefined,
    nationality: getString(['Nationality', 'nationality']) || undefined,
    shirtNumber: getOptionalNumber(['ShirtNumber', 'shirtNumber']),
    coach: getString(['Coach', 'coach']) || undefined,
    isCoach: getBool(['IsCoach', 'isCoach']),
    weeksInClub: getOptionalNumber(['WeeksInClub', 'weeksInClub']),
    lastMatchDate: getString(['LastMatchDate', 'lastMatchDate']) || undefined,
    lastMatchRating: getOptionalNumber(['LastMatchRating', 'lastMatchRating']),
    lastMatchPosition: getString(['LastMatchPosition', 'lastMatchPosition']) || undefined,
    category: getString(['Category', 'category']) || undefined,
    positionRatings:
      positionRatings && Object.keys(positionRatings).length > 0 ? positionRatings : undefined,
  };
}

// CSV column mappings (supports multiple languages)
const CSV_COLUMN_MAPPINGS: Record<string, string> = {
  // English
  'playerid': 'playerId',
  'player id': 'playerId',
  'id': 'playerId',
  'name': 'name',
  'firstname': 'firstName',
  'first name': 'firstName',
  'lastname': 'lastName',
  'last name': 'lastName',
  'age': 'age',
  'days': 'ageDays',
  'age days': 'ageDays',
  'tsi': 'tsi',
  'salary': 'salary',
  'wage': 'salary',
  'form': 'form',
  'experience': 'experience',
  'xp': 'experience',
  'leadership': 'leadership',
  'le': 'leadership',
  'loyalty': 'loyalty',
  'loy': 'loyalty',
  'stamina': 'stamina',
  'st': 'stamina',
  'keeper': 'keeper',
  'goalkeeper': 'keeper',
  'kp': 'keeper',
  'defending': 'defending',
  'defense': 'defending',
  'de': 'defending',
  'playmaking': 'playmaking',
  'pm': 'playmaking',
  'winger': 'winger',
  'wi': 'winger',
  'passing': 'passing',
  'ps': 'passing',
  'scoring': 'scoring',
  'sc': 'scoring',
  'set pieces': 'setPieces',
  'setpieces': 'setPieces',
  'sp': 'setPieces',
  'specialty': 'specialty',
  'speciality': 'specialty',
  'mother club bonus': 'motherClubBonus',
  'mc': 'motherClubBonus',
  'injuries': 'injuries',
  'injury status': 'injuries',
  'cards': 'cards',
  'warnings': 'cards',
  'warning status': 'cards',
  'transfer listed': 'transferListed',
  'positioned': 'positioned',
  'nationality': 'nationality',
  'shirt number': 'shirtNumber',
  'coach': 'coach',
  'weeks in club': 'weeksInClub',
  'last match date': 'lastMatchDate',
  'last match rating': 'lastMatchRating',
  'last match position': 'lastMatchPosition',
  'category': 'category',
  
  // Personality
  'agreeability': 'agreeability',
  'aggressiveness': 'aggressiveness',
  'honesty': 'honesty',

  // Position Ratings
  'gk': 'rating_GK',
  'cd': 'rating_CD',
  'cd o': 'rating_CD_O',
  'cd tw': 'rating_CD_TW',
  'wb': 'rating_WB',
  'wb o': 'rating_WB_O',
  'wb d': 'rating_WB_D',
  'wb tm': 'rating_WB_TM',
  'im': 'rating_IM',
  'im o': 'rating_IM_O',
  'im d': 'rating_IM_D',
  'im tw': 'rating_IM_TW',
  'w': 'rating_W',
  'w o': 'rating_W_O',
  'w d': 'rating_W_D',
  'w tm': 'rating_W_TM',
  'fw': 'rating_FW',
  'fw d': 'rating_FW_D',
  'fw tw': 'rating_FW_TW',

  // Bosnian/Croatian/Serbian
  'državljanstvo': 'nationality',
  'broj dresa': 'shirtNumber',
  'id igrača': 'playerId',
  'ime': 'name',
  'trener': 'coach',
  'godina': 'age',
  'dana': 'ageDays',
  'plata': 'salary',
  'forma': 'form',
  'iskustvo': 'experience',
  'vodstvo': 'leadership',
  'lojalnost': 'loyalty',
  'izdržljivost': 'stamina',
  'golman': 'keeper',
  'odbrana': 'defending',
  'veza': 'playmaking',
  'krilo': 'winger',
  'dodavanje': 'passing',
  'napad': 'scoring',
  'prekidi': 'setPieces',
  'specijalnost': 'specialty',
  'bonus matičnog kluba': 'motherClubBonus',
  'povrede': 'injuries',
  'povrede:': 'injuries',
  'upozorenja': 'cards',
  'na transfer listi': 'transferListed',
  'sedmica u klubu': 'weeksInClub',
  'datum posljednje utakmice': 'lastMatchDate',
  'ocjena sa posljednje utakmice': 'lastMatchRating',
  'pozicija na posljednjoj utakmici': 'lastMatchPosition',
  'kategorija': 'category',
};

// Specialty mappings (multi-language)
const SPECIALTY_MAPPINGS: Record<string, Specialty> = {
  '': 'none',
  'none': 'none',
  'technical': 'technical',
  'tehnički': 'technical',
  'tehničar': 'technical',
  'quick': 'quick',
  'brz': 'quick',
  'powerful': 'powerful',
  'snažan': 'powerful',
  'unpredictable': 'unpredictable',
  'nepredvidiv': 'unpredictable',
  'head': 'head',
  'head specialist': 'head',
  'glava': 'head',
  'glavonja': 'head',
  'regainer': 'regainer',
  'support': 'support',
  // German
  'technisch': 'technical',
  'schnell': 'quick',
  'kräftig': 'powerful',
  'unberechenbar': 'unpredictable',
  'kopfball': 'head',
  // French
  'technique': 'technical',
  'rapide': 'quick',
  'puissant': 'powerful',
  'imprévisible': 'unpredictable',
  // Spanish
  'técnico': 'technical',
  'rápido': 'quick',
  'potente': 'powerful',
  'impredecible': 'unpredictable',
  // Italian
  'tecnico': 'technical',
  'veloce': 'quick',
  'imprevedibile': 'unpredictable',
  // Dutch
  'snel': 'quick',
  'krachtig': 'powerful',
  'onvoorspelbaar': 'unpredictable',
  // Swedish
  'teknisk': 'technical',
  'snabb': 'quick',
  'stark': 'powerful',
  'oförutsägbar': 'unpredictable',
};

// Hattrick CSV exports use a fixed column order across languages.
// When header names are not recognized (unknown locale), fall back to
// positional mapping based on the canonical export layout.
const POSITIONAL_COLUMN_MAP: readonly string[] = [
  'nationality',       // 0
  'shirtNumber',       // 1
  'name',              // 2
  'playerId',          // 3
  'coach',             // 4
  'specialty',         // 5
  'motherClubBonus',   // 6
  'injuries',          // 7
  'cards',             // 8
  'transferListed',    // 9
  'age',               // 10
  'ageDays',           // 11
  'tsi',               // 12
  'salary',            // 13
  'weeksInClub',       // 14
  'experience',        // 15
  'leadership',        // 16
  'loyalty',           // 17
  'form',              // 18
  'stamina',           // 19
  'keeper',            // 20
  'defending',         // 21
  'playmaking',        // 22
  'winger',            // 23
  'passing',           // 24
  'scoring',           // 25
  'setPieces',         // 26
  'lastMatchDate',     // 27
  'lastMatchRating',   // 28
  'lastMatchPosition', // 29
  'category',          // 30
];

// Parse CSV data
export function parseHattrickCSV(csvString: string): Player[] {
  const lines = csvString.trim().split('\n');
  if (lines.length < 2) {
    throw new Error('CSV file must have at least a header row and one data row');
  }

  // Parse header row
  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().trim());

  // Map headers to our field names
  const columnMap: Record<number, string> = {};
  const unmappedHeaders: string[] = [];
  let mappedCount = 0;
  headers.forEach((header, index) => {
    const mappedField = CSV_COLUMN_MAPPINGS[header];
    if (mappedField) {
      columnMap[index] = mappedField;
      mappedCount++;
    } else if (header) {
      unmappedHeaders.push(header);
    }
  });

  // If most headers are unrecognized, the file is likely in a language we
  // don't have mappings for. Fall back to positional mapping.
  const usePositionalMapping =
    mappedCount < headers.filter(Boolean).length * 0.5 &&
    headers.length >= POSITIONAL_COLUMN_MAP.length - 1;

  if (usePositionalMapping) {
    const positionalMap: Record<number, string> = {};
    headers.forEach((_, index) => {
      const field = POSITIONAL_COLUMN_MAP[index];
      if (field) positionalMap[index] = field;
    });
    // Replace header-based mapping entirely
    for (const key of Object.keys(columnMap)) delete columnMap[Number(key)];
    Object.assign(columnMap, positionalMap);
    console.info(
      '[hattrick-lineup] Unrecognized CSV headers; falling back to positional column mapping ' +
      '(canonical Hattrick export order).'
    );
  } else if (unmappedHeaders.length > 0) {
    console.warn(
      `[hattrick-lineup] Unmapped CSV columns: ${unmappedHeaders.join(', ')}. ` +
      'These columns were ignored during import.'
    );
  }

  const players: Player[] = [];

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    const playerData: Record<string, string> = {};

    values.forEach((value, index) => {
      const field = columnMap[index];
      if (field) {
        playerData[field] = value.trim();
      }
    });

    // Only create player if we have an ID or name
    // Skip non-players (coach/staff have Positioned = -1)
    if (playerData.playerId || playerData.name) {
      const positioned = parseInt(playerData.positioned || '100', 10);
      if (positioned === -1) continue; // Skip coach/staff entries
      players.push(createPlayerFromCSVData(playerData, i));
    }
  }

  return players;
}

// Parse a single CSV line handling quoted values
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}

// Create a Player from CSV data
function createPlayerFromCSVData(data: Record<string, string>, rowIndex: number): Player {
  const getInteger = (key: string, defaultValue = 0): number => {
    const parsed = Number.parseInt(data[key] || '', 10);
    return Number.isNaN(parsed) ? defaultValue : parsed;
  };

  const getDecimal = (key: string): number | undefined => {
    const normalized = (data[key] || '').trim().replace(',', '.');
    if (!normalized) return undefined;
    const parsed = Number.parseFloat(normalized);
    return Number.isNaN(parsed) ? undefined : parsed;
  };

  const getBoolean = (key: string): boolean => {
    const value = (data[key] || '').trim().toLowerCase();
    return ['1', 'true', 'da', 'yes', 'x', '✓'].includes(value);
  };

  // Parse name - might be single field or first/last
  let firstName = data.firstName || '';
  let lastName = data.lastName || '';
  
  if (data.name && !firstName && !lastName) {
    const nameParts = data.name.split(' ');
    firstName = nameParts[0] || '';
    lastName = nameParts.slice(1).join(' ') || '';
  }

  // Parse specialty
  const specialtyRaw = (data.specialty || '').toLowerCase();
  const specialty = SPECIALTY_MAPPINGS[specialtyRaw] || 'none';

  // Parse mother club bonus (could be "1", "true", "Da", etc.)
  const mcbRaw = (data.motherClubBonus || '').toLowerCase();
  const motherClubBonus = mcbRaw === '1' || mcbRaw === 'true' || mcbRaw === 'da' || mcbRaw === 'yes' || mcbRaw === '♥';

  // Parse transfer listed
  const tlRaw = (data.transferListed || '').toLowerCase();
  const transferListed = tlRaw === '1' || tlRaw === 'true' || tlRaw === 'da' || tlRaw === 'yes';

  // Parse injuries (empty or number)
  // Internal convention: -1 = healthy, 0 = bruised (playable), >0 = weeks injured (not playable)
  let injuryLevel = -1; // Default healthy
  const injuryStr = data.injuries ? data.injuries.trim() : '';
  
  if (injuryStr) {
    if (injuryStr === '+0') {
      injuryLevel = 0; // Bruised
    } else {
      const val = parseInt(injuryStr, 10);
      if (!isNaN(val)) {
        injuryLevel = val;
      }
    }
  }

  // Parse cards/warnings
  const cards = getInteger('cards');

  // Parse personality
  const agreeability = data.agreeability || '';
  const aggressiveness = data.aggressiveness || '';
  const honesty = data.honesty || '';

  // Parse position ratings
  const positionRatings: Partial<Record<ImportedRatingKey, number>> = {};
  const ratingKeys = [
    'rating_GK',
    'rating_CD', 'rating_CD_O', 'rating_CD_TW',
    'rating_WB', 'rating_WB_O', 'rating_WB_D', 'rating_WB_TM',
    'rating_IM', 'rating_IM_O', 'rating_IM_D', 'rating_IM_TW',
    'rating_W', 'rating_W_O', 'rating_W_D', 'rating_W_TM',
    'rating_FW', 'rating_FW_D', 'rating_FW_TW'
  ];

  ratingKeys.forEach(key => {
    if (data[key]) {
      // Remove 'rating_' prefix for cleaner storage
      const shortKey = key.replace('rating_', '') as ImportedRatingKey;
      const val = parseFloat(data[key]);
      if (!isNaN(val)) {
        positionRatings[shortKey] = val;
      }
    }
  });

  return {
    id: data.playerId || `csv-${rowIndex}`,
    firstName,
    lastName,
    age: getInteger('age', 17),
    ageDays: getInteger('ageDays'),
    tsi: getInteger('tsi'),
    salary: getInteger('salary'),
    form: getInteger('form', 5),
    experience: getInteger('experience'),
    leadership: getInteger('leadership'),
    loyalty: getInteger('loyalty'),
    motherClubBonus,
    skills: {
      stamina: getInteger('stamina'),
      keeper: getInteger('keeper'),
      defending: getInteger('defending'),
      playmaking: getInteger('playmaking'),
      winger: getInteger('winger'),
      passing: getInteger('passing'),
      scoring: getInteger('scoring'),
      setPieces: getInteger('setPieces'),
    },
    specialty,
    injuryLevel: isNaN(injuryLevel) ? -1 : injuryLevel,
    cards,
    transferListed,
    nationality: data.nationality || undefined,
    shirtNumber: data.shirtNumber ? getInteger('shirtNumber') : undefined,
    coach: data.coach || undefined,
    isCoach: getBoolean('coach') || (!!data.coach && data.coach !== ''),
    weeksInClub: data.weeksInClub ? getInteger('weeksInClub') : undefined,
    lastMatchDate: data.lastMatchDate || undefined,
    lastMatchRating: getDecimal('lastMatchRating'),
    lastMatchPosition: data.lastMatchPosition || undefined,
    category: data.category || undefined,
    agreeability,
    aggressiveness,
    honesty,
    positionRatings: Object.keys(positionRatings).length > 0 ? positionRatings : undefined,
  };
}

// Detect and parse data (auto-detect format)
export function parseHattrickData(data: string): Player[] {
  const trimmed = data.trim();
  
  // Try XML first
  if (trimmed.startsWith('<') || trimmed.startsWith('<?xml')) {
    try {
      return parseHattrickXML(trimmed);
    } catch {
      // Fall through to try other formats
    }
  }
  
  // Try JSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const jsonData = JSON.parse(trimmed);
      return parseHattrickJSON(jsonData);
    } catch {
      // Fall through to try CSV
    }
  }
  
  // Try CSV (check if first line looks like headers with commas)
  if (trimmed.includes(',') && trimmed.includes('\n')) {
    try {
      const players = parseHattrickCSV(trimmed);
      if (players.length > 0) {
        return players;
      }
    } catch {
      // Fall through to error
    }
  }
  
  throw new Error('Could not parse data. Please provide valid XML, JSON, or CSV format.');
}
