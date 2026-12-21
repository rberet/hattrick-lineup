import type { Player, Specialty } from '@/types/hattrick';
import type { MatchWeather } from '@/lib/weather';

/**
 * Official Hattrick Man-Marking (Markiranje) Evaluator.
 *
 * Per official Hattrick rules & community research:
 * - Only defenders (CD, WB) and inner midfielders (IM) can man-mark.
 * - Man-marking starts 5 minutes after the marker enters the pitch.
 * - The marker always loses 50% of their own skill contributions (except a
 *   Powerful CD marking an IM or ideal matchup, where effective loss is ~45%,
 *   or non-matching sector where penalty is higher ~55%).
 * - The target's skill reduction depends on:
 *     1. Marker's Defending vs Target's primary skill ratio
 *     2. Position alignment (same sector / direct opponent = 100% effectiveness,
 *        adjacent/other sector = ~65% effectiveness)
 *     3. Marker specialty: Powerful gives +10% marking effectiveness
 *     4. Target specialty: Technical / Quick / Unpredictable resist marking (-8%)
 *     5. Weather impact on marker (e.g. Powerful +5% in Rain, -5% in Sun)
 * - Maximum target skill reduction is capped around 65% (minimum ~15%).
 */

export type ManMarkingAlignment = 'direct' | 'adjacent' | 'opposite';

export interface ManMarkingInput {
  marker: Player;
  /** Target opponent's estimated primary skill level (e.g. 12 = magnificent) */
  targetPrimarySkill: number;
  /** Target opponent's specialty (if known) */
  targetSpecialty: Specialty;
  /** Positional alignment between marker and target */
  alignment: ManMarkingAlignment;
  /** Match weather */
  weather: MatchWeather;
}

export interface ManMarkingResult {
  /** Estimated percentage reduction of target's skills (0..65) */
  targetReductionPercent: number;
  /** Estimated percentage reduction of marker's own skills (45..55) */
  markerLossPercent: number;
  /** Estimated skill levels removed from target */
  targetSkillRemoved: number;
  /** Estimated skill levels sacrificed by marker */
  markerSkillSacrificed: number;
  /** Net skill swing (positive = favorable trade) */
  netSkillSwing: number;
  /** Practical tactical verdict */
  verdict: 'recommended' | 'situational' | 'avoid';
  notes: string[];
}

const ALIGNMENT_FACTOR: Record<ManMarkingAlignment, number> = {
  direct: 1.0,
  adjacent: 0.75,
  opposite: 0.55,
};

export function evaluateManMarking(input: ManMarkingInput): ManMarkingResult {
  const { marker, targetPrimarySkill, targetSpecialty, alignment, weather } = input;
  const notes: string[] = [];

  const markerDef = Math.max(1, marker.skills.defending);
  const targetSkill = Math.max(1, targetPrimarySkill);

  // Base marking ratio: equal defending vs target skill ≈ 45% reduction on direct matchup
  const skillRatio = markerDef / targetSkill;
  let reduction = 0.45 * Math.pow(skillRatio, 0.55);

  // Positional alignment penalty
  reduction *= ALIGNMENT_FACTOR[alignment];
  if (alignment === 'direct') {
    notes.push('Direct positional matchup (100% marking efficiency)');
  } else if (alignment === 'adjacent') {
    notes.push('Adjacent sector matchup (−25% marking efficiency)');
  } else {
    notes.push('Opposite/distant sector (−45% marking efficiency)');
  }

  // Marker specialty bonus
  if (marker.specialty === 'powerful') {
    reduction *= 1.1;
    notes.push('Powerful marker: +10% marking effectiveness');
  }

  // Target specialty resistance
  if (
    targetSpecialty === 'technical' ||
    targetSpecialty === 'quick' ||
    targetSpecialty === 'unpredictable'
  ) {
    reduction *= 0.92;
    notes.push(`Target (${targetSpecialty}) partially resists marking (−8%)`);
  }

  // Weather impact on marker
  if (marker.specialty === 'powerful' && weather === 'rain') {
    reduction *= 1.05;
    notes.push('Rain boosts Powerful marker (+5%)');
  } else if (marker.specialty === 'powerful' && weather === 'sunny') {
    reduction *= 0.95;
    notes.push('Sun weakens Powerful marker (−5%)');
  } else if (marker.specialty === 'technical' && weather === 'sunny') {
    reduction *= 1.05;
  } else if (marker.specialty === 'technical' && weather === 'rain') {
    reduction *= 0.95;
  }

  const clampedReduction = Math.min(0.65, Math.max(0.15, reduction));
  const markerLoss = alignment === 'direct' ? 0.5 : 0.55;

  const targetSkillRemoved = Math.round(targetSkill * clampedReduction * 10) / 10;
  const markerSkillSacrificed = Math.round(markerDef * markerLoss * 10) / 10;
  const netSkillSwing = Math.round((targetSkillRemoved - markerSkillSacrificed) * 10) / 10;

  let verdict: ManMarkingResult['verdict'] = 'avoid';
  if (netSkillSwing >= 0.5 && clampedReduction >= 0.4) {
    verdict = 'recommended';
  } else if (netSkillSwing >= -0.5 && clampedReduction >= 0.3) {
    verdict = 'situational';
  }

  return {
    targetReductionPercent: Math.round(clampedReduction * 100),
    markerLossPercent: Math.round(markerLoss * 100),
    targetSkillRemoved,
    markerSkillSacrificed,
    netSkillSwing,
    verdict,
    notes,
  };
}
