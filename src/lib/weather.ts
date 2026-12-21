import type { Player, Specialty } from '@/types/hattrick';

export type MatchWeather = 'sunny' | 'partlyCloudy' | 'overcast' | 'rain';

/**
 * Official Hattrick weather skill multiplier for a player's specialty:
 * - Sunny: Technical +5% (1.05), Powerful -5% (0.95), Quick -5% (0.95)
 * - Rain:  Powerful +5% (1.05), Technical -5% (0.95), Quick -5% (0.95)
 * - Partly Cloudy / Overcast: neutral (1.0)
 */
export function getWeatherSkillMultiplier(
  specialty: Specialty,
  weather?: MatchWeather
): number {
  if (!weather || weather === 'partlyCloudy' || weather === 'overcast') return 1;
  if (weather === 'sunny') {
    if (specialty === 'technical') return 1.05;
    if (specialty === 'powerful' || specialty === 'quick') return 0.95;
  } else if (weather === 'rain') {
    if (specialty === 'powerful') return 1.05;
    if (specialty === 'technical' || specialty === 'quick') return 0.95;
  }
  return 1;
}

export interface WeatherPlayerImpact {
  player: Player;
  specialty: Specialty;
  effect: 'positive' | 'negative';
  percentDelta: number;
  note: string;
}

export interface SpecialEventSynergy {
  weather: MatchWeather;
  impacts: WeatherPlayerImpact[];
  positiveCount: number;
  negativeCount: number;
  cornerThreatScore: number;
  hasHeadDefense: boolean;
  hasQuickDefense: boolean;
  creativeSeCount: number;
}

/**
 * Evaluate official Hattrick weather effects on starting players' specialties:
 * - Sunny: Technical +5%, Powerful −5% (plus stamina drain), Quick −5%
 * - Rain: Powerful +5%, Technical −5%, Quick −5%
 * - Partly Cloudy / Overcast: neutral
 */
export function evaluateWeatherAndSynergy(
  startingPlayers: Player[],
  weather: MatchWeather
): SpecialEventSynergy {
  const impacts: WeatherPlayerImpact[] = [];

  for (const player of startingPlayers) {
    if (weather === 'sunny') {
      if (player.specialty === 'technical') {
        impacts.push({
          player,
          specialty: 'technical',
          effect: 'positive',
          percentDelta: 5,
          note: '+5% skills in sun',
        });
      } else if (player.specialty === 'powerful') {
        impacts.push({
          player,
          specialty: 'powerful',
          effect: 'negative',
          percentDelta: -5,
          note: '−5% skills & extra fatigue in sun',
        });
      } else if (player.specialty === 'quick') {
        impacts.push({
          player,
          specialty: 'quick',
          effect: 'negative',
          percentDelta: -5,
          note: '−5% defending/scoring in sun',
        });
      }
    } else if (weather === 'rain') {
      if (player.specialty === 'powerful') {
        impacts.push({
          player,
          specialty: 'powerful',
          effect: 'positive',
          percentDelta: 5,
          note: '+5% skills in rain',
        });
      } else if (player.specialty === 'technical') {
        impacts.push({
          player,
          specialty: 'technical',
          effect: 'negative',
          percentDelta: -5,
          note: '−5% skills in rain',
        });
      } else if (player.specialty === 'quick') {
        impacts.push({
          player,
          specialty: 'quick',
          effect: 'negative',
          percentDelta: -5,
          note: '−5% defending/scoring in rain',
        });
      }
    }
  }

  const headCount = startingPlayers.filter((p) => p.specialty === 'head').length;
  const quickCount = startingPlayers.filter((p) => p.specialty === 'quick').length;
  const unpredictableCount = startingPlayers.filter((p) => p.specialty === 'unpredictable').length;
  const technicalCount = startingPlayers.filter((p) => p.specialty === 'technical').length;
  const maxSetPieces = startingPlayers.reduce((m, p) => Math.max(m, p.skills.setPieces), 0);

  return {
    weather,
    impacts,
    positiveCount: impacts.filter((i) => i.effect === 'positive').length,
    negativeCount: impacts.filter((i) => i.effect === 'negative').length,
    cornerThreatScore: Math.round((headCount * 2 + maxSetPieces * 0.4) * 10) / 10,
    hasHeadDefense: headCount > 0,
    hasQuickDefense: quickCount > 0,
    creativeSeCount: quickCount + unpredictableCount + technicalCount + headCount,
  };
}
