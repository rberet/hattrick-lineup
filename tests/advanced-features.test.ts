import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateTeamRatings,
  calculateEffectiveTeamRatings,
  calculateHatStats,
  calculateLoddarStats,
  calculateTacticLevel,
  calculatePlayerRating,
} from '../src/lib/ratings';
import { calculateMatchPrediction } from '../src/lib/match-prediction';
import {
  calculateStaminaAtMinute,
  simulateLineupStaminaTimeline,
} from '../src/lib/stamina-timeline';
import { evaluateManMarking } from '../src/lib/man-marking';
import { recommendSquadTraining } from '../src/lib/training';
import type { LineupPlayer, Player, TeamRatings } from '../src/types/hattrick';

function makePlayer(
  id: string,
  overrides: Partial<Omit<Player, 'skills'>> & { skills?: Partial<Player['skills']> } = {}
): Player {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 22,
    ageDays: 0,
    tsi: 4000,
    salary: 1500,
    form: 8,
    experience: 6,
    leadership: 5,
    loyalty: 10,
    motherClubBonus: false,
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
    skills: {
      stamina: 8,
      keeper: 1,
      defending: 7,
      playmaking: 7,
      winger: 7,
      passing: 7,
      scoring: 7,
      setPieces: 7,
      ...overrides.skills,
    },
  };
}

test('Match Context: Team Spirit, Confidence, PIC/MOTS and Home/Derby modify ratings accurately', () => {
  const base: TeamRatings = {
    midfield: 10,
    rightDefense: 10,
    centralDefense: 10,
    leftDefense: 10,
    rightAttack: 10,
    centralAttack: 10,
    leftAttack: 10,
  };

  const pic = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { attitude: 'pic' }).ratings;
  const mots = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { attitude: 'mots' }).ratings;
  assert.equal(pic.midfield, 8.4); // 10 * 0.83945 -> 8.4
  assert.equal(mots.midfield, 11.1); // 10 * 1.1149 -> 11.1

  const home = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { location: 'home' }).ratings;
  const derby = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { location: 'awayDerby' }).ratings;
  assert.equal(home.midfield, 12.0); // 10 * 1.19892 -> 12.0
  assert.equal(derby.midfield, 11.1); // 10 * 1.11493 -> 11.1

  const highTs = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { teamSpirit: 9 }).ratings;
  const lowTs = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { teamSpirit: 1 }).ratings;
  assert.ok(highTs.midfield > 10 && lowTs.midfield < 10);
  assert.equal(highTs.centralAttack, 10);

  const highConf = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { confidence: 9 }).ratings;
  const lowConf = calculateEffectiveTeamRatings(base, 'normal', 'neutral', { confidence: 1 }).ratings;
  assert.ok(highConf.centralAttack > 10 && lowConf.centralAttack < 10);
  assert.equal(highConf.midfield, 10);
});

test('HatStats, LoddarStats and Tactic Level calculations return official metrics', () => {
  const ratings: TeamRatings = {
    midfield: 10,
    rightDefense: 8,
    centralDefense: 9,
    leftDefense: 8,
    rightAttack: 7,
    centralAttack: 9,
    leftAttack: 7,
  };
  // 4 * (3*10 + 8 + 9 + 8 + 7 + 9 + 7) = 4 * 78 = 312
  assert.equal(calculateHatStats(ratings), 312);

  const loddarNormal = calculateLoddarStats(ratings, 'normal', 0);
  const loddarCa = calculateLoddarStats(ratings, 'counterAttacks', 12);
  assert.ok(loddarNormal > 10 && loddarNormal < 80);
  assert.ok(loddarCa > loddarNormal, 'CA tactic level boosts LoddarStats attack weight');

  const squad = [
    makePlayer('gk', { skills: { keeper: 10, defending: 4, passing: 3 } }),
    makePlayer('cd', { specialty: 'powerful', skills: { defending: 12, passing: 9, scoring: 5, setPieces: 8 } }),
    makePlayer('im', { specialty: 'unpredictable', skills: { defending: 8, passing: 12, scoring: 8, setPieces: 10 } }),
    makePlayer('fw', { skills: { defending: 4, passing: 10, scoring: 13, setPieces: 11 } }),
  ];
  const lineup: LineupPlayer[] = [
    { playerId: 'gk', position: 'keeper', order: 'normal' },
    { playerId: 'cd', position: 'centralDefender', order: 'normal' },
    { playerId: 'im', position: 'innerMidfield', order: 'normal' },
    { playerId: 'fw', position: 'centralForward', order: 'normal' },
  ];

  assert.equal(calculateTacticLevel(squad, lineup, 'normal'), 0);
  assert.ok(calculateTacticLevel(squad, lineup, 'attackInTheMiddle') > 0);
  assert.ok(calculateTacticLevel(squad, lineup, 'counterAttacks') > 0);
  assert.ok(calculateTacticLevel(squad, lineup, 'pressing') > 0);
  assert.ok(calculateTacticLevel(squad, lineup, 'longShots') > 0);
  assert.ok(calculateTacticLevel(squad, lineup, 'playCreatively') > 0);
});

test('Match Predictor reflects AIM, AoW, Pressing and Counter-Attacks tactics', () => {
  const centerHeavy: TeamRatings = {
    midfield: 10,
    rightDefense: 8,
    centralDefense: 10,
    leftDefense: 8,
    rightAttack: 4,
    centralAttack: 14,
    leftAttack: 4,
  };
  const balancedOpp: TeamRatings = {
    midfield: 10,
    rightDefense: 9,
    centralDefense: 9,
    leftDefense: 9,
    rightAttack: 8,
    centralAttack: 8,
    leftAttack: 8,
  };

  const normalPred = calculateMatchPrediction(centerHeavy, balancedOpp, 1);
  const aimPred = calculateMatchPrediction(centerHeavy, balancedOpp, 1, {
    homeTactic: 'attackInTheMiddle',
    homeTacticLevel: 14,
  });
  assert.ok(
    aimPred.expectedHomeGoals > normalPred.expectedHomeGoals,
    'AIM should raise xG for a central-attack-heavy team'
  );

  const pressingPred = calculateMatchPrediction(balancedOpp, balancedOpp, 1, {
    homeTactic: 'pressing',
    homeTacticLevel: 12,
  });
  const baseBalanced = calculateMatchPrediction(balancedOpp, balancedOpp, 1);
  assert.ok(
    pressingPred.expectedHomeGoals < baseBalanced.expectedHomeGoals &&
      pressingPred.expectedAwayGoals < baseBalanced.expectedAwayGoals,
    'Pressing should reduce regular chances for both teams'
  );

  const weakMid = { ...balancedOpp, midfield: 5 };
  const noCa = calculateMatchPrediction(weakMid, balancedOpp, 1);
  const withCa = calculateMatchPrediction(weakMid, balancedOpp, 1, {
    homeTactic: 'counterAttacks',
    homeTacticLevel: 14,
  });
  assert.ok(
    withCa.expectedHomeGoals > noCa.expectedHomeGoals,
    'Counter-Attacks should generate bonus xG when possession < 50%'
  );
});

test('Weather integrates directly into player and team ratings', () => {
  const tech = makePlayer('tech', { specialty: 'technical', skills: { playmaking: 10 } });
  const pow = makePlayer('pow', { specialty: 'powerful', skills: { playmaking: 10 } });

  const techSun = calculatePlayerRating(tech, 'innerMidfield', 'normal', { weather: 'sunny' });
  const techRain = calculatePlayerRating(tech, 'innerMidfield', 'normal', { weather: 'rain' });
  assert.ok(techSun > techRain, 'Technical player should rate higher in Sun than Rain');

  const powRain = calculateTeamRatings([pow], [{ playerId: 'pow', position: 'innerMidfield', order: 'normal' }], 'rain');
  const powSun = calculateTeamRatings([pow], [{ playerId: 'pow', position: 'innerMidfield', order: 'normal' }], 'sunny');
  assert.ok(powRain.midfield > powSun.midfield, 'Powerful player should contribute more midfield in Rain than Sun');
});

test('Stamina minute-by-minute curve models halftime recovery, pressing drain, and sub suggestions', () => {
  const at40 = calculateStaminaAtMinute(5, 40, 0, false);
  const at45 = calculateStaminaAtMinute(5, 45, 0, false);
  assert.ok(at45 > at40, 'Halftime break at 45 should restore stamina');

  const normal90 = calculateStaminaAtMinute(6, 90, 0, false);
  const pressing90 = calculateStaminaAtMinute(6, 90, 0, true);
  assert.ok(pressing90 < normal90, 'Pressing should accelerate stamina drain');

  const tired = makePlayer('tired', { skills: { stamina: 4 } });
  const fit = makePlayer('fit', { skills: { stamina: 9 } });
  const summary = simulateLineupStaminaTimeline(
    [tired, fit],
    [
      { playerId: 'tired', position: 'innerMidfield', order: 'normal' },
      { playerId: 'fit', position: 'centralDefender', order: 'normal' },
    ],
    'normal',
    90
  );
  assert.equal(summary.points.length, 19); // 0, 5, ..., 90
  assert.equal(summary.suggestions.length, 1);
  assert.equal(summary.suggestions[0].player.id, 'tired');
  assert.ok(summary.suggestions[0].recommendedSubMinute >= 46 && summary.suggestions[0].recommendedSubMinute <= 80);
});

test('Training advisor connects Assistant Coach staff bonus to reduce estimated weeks', () => {
  const youngSquad = [
    makePlayer('f1', { age: 18, skills: { scoring: 6, playmaking: 3, defending: 3, winger: 3 } }),
    makePlayer('f2', { age: 19, skills: { scoring: 6, playmaking: 3, defending: 3, winger: 3 } }),
  ];

  const noStaff = recommendSquadTraining(youngSquad)[0];
  const withTwoL5 = recommendSquadTraining(youngSquad, { assistantCoachBonus: 0.35 })[0];
  assert.ok(
    withTwoL5.estimatedWeeks < noStaff.estimatedWeeks,
    `Staff bonus should reduce weeks (${withTwoL5.estimatedWeeks} < ${noStaff.estimatedWeeks})`
  );
});

test('Man-Marking evaluator scores direct Powerful marker favorably and penalizes opposite sector', () => {
  const powMarker = makePlayer('m1', { specialty: 'powerful', skills: { defending: 13 } });

  const directRain = evaluateManMarking({
    marker: powMarker,
    targetPrimarySkill: 15,
    targetSpecialty: 'none',
    alignment: 'direct',
    weather: 'rain',
  });
  const oppositeSun = evaluateManMarking({
    marker: powMarker,
    targetPrimarySkill: 15,
    targetSpecialty: 'technical',
    alignment: 'opposite',
    weather: 'sunny',
  });

  assert.ok(directRain.targetReductionPercent > oppositeSun.targetReductionPercent);
  assert.ok(directRain.netSkillSwing > oppositeSun.netSkillSwing);
  assert.equal(directRain.verdict, 'recommended');
  assert.equal(oppositeSun.verdict, 'avoid');
});
