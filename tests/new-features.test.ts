import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseYouthCSV,
  evaluateYouthProspect,
  recommendYouthTraining,
  estimatePromotionDate,
} from '../src/lib/youth';
import {
  calculateCaptainScore,
  calculateTeamExperience,
  rankCaptainCandidates,
  rankSetPiecesCandidates,
  calculateIndirectSetPieces,
} from '../src/lib/set-pieces';
import { evaluateWeatherAndSynergy } from '../src/lib/weather';
import {
  estimatePlayerHealing,
  estimateExactInjuryFromTsi,
} from '../src/lib/healing';
import {
  optimizeLineupByObjective,
  calculateTeamRatings,
} from '../src/lib/ratings';
import type { Player, Position } from '../src/types/hattrick';

function makePlayer(
  id: string,
  overrides: Partial<Omit<Player, 'skills'>> & { skills?: Partial<Player['skills']> } = {}
): Player {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 24,
    ageDays: 0,
    tsi: 5000,
    salary: 2000,
    form: 7,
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
      defending: 5,
      playmaking: 5,
      winger: 5,
      passing: 5,
      scoring: 5,
      setPieces: 5,
      ...overrides.skills,
    },
  };
}

const SAMPLE_YOUTH_CSV = `Državljanstvo,Broj dresa,Ime,ID Igrača,Specijalnost,Povrede:,Upozorenja,Godina,Dana,Dana do mogućnosti promocije,Starost pri promociji,Dana na promociji,Golman,Golman,Odbrana,Odbrana,Veza,Veza,Krilo,Krilo,Dodavanje,Dodavanje,Napad,Napad,Prekidi,Prekidi,Datum posljednje utakmice,Ocjena sa posljednje utakmice,Pozicija na posljednjoj utakmici
Bosna i Hercegovina,,Ahmed Bajrović,443556381,,,,16,66,72,17,26,,,6,/?,,,,,,,?,/8,,,,,
Bosna i Hercegovina,,Faris Mutlak,434526376,Glavonja,,,16,40,72,17,0,,,?,/3,?,/6,3,/3,4,/4,,,,,11.12.2026.,4,LK
Bosna i Hercegovina,,Emil Kadić,432753428,,,,17,11,0,17,11,,,?,/4,?,/5,,,7,/7,?,/5,,,11.12.2026.,3.5,LB`;

test('Youth Academy: parses localized youth CSV, evaluates prospects and recommends distinct primary/secondary training', () => {
  const youth = parseYouthCSV(SAMPLE_YOUTH_CSV);
  assert.equal(youth.length, 3);
  assert.equal(youth[0].name, 'Ahmed Bajrović');
  assert.equal(youth[0].skills.defending.current, 6);
  assert.equal(youth[0].skills.defending.max, null);
  assert.equal(youth[0].skills.scoring.max, 8);
  assert.equal(youth[1].specialty, 'head');
  assert.equal(youth[2].daysToPromotion, 0);

  const refDate = new Date('2026-12-13T00:00:00Z');
  const ahmedEval = evaluateYouthProspect(youth[0], refDate);
  const emilEval = evaluateYouthProspect(youth[2], refDate);
  assert.equal(ahmedEval.tier, 'star');
  assert.equal(emilEval.canPromoteNow, true);
  assert.equal(estimatePromotionDate(youth[0], refDate), '2027-02-23');

  const rec = recommendYouthTraining(youth, refDate);
  assert.ok(rec);
  assert.notEqual(rec.primarySkill, rec.secondarySkill, 'Primary and secondary youth training must target different skills');
  assert.equal(rec.primarySkill, 'scoring', '8-max scoring gap should be top primary target');
});

test('Captain, Team Experience, Set Pieces Taker and Indirect Set Pieces match official formulas', () => {
  const gk = makePlayer('gk', { experience: 5, leadership: 4, skills: { keeper: 12, setPieces: 6 } });
  const cap = makePlayer('cap', { experience: 10, leadership: 7, skills: { defending: 8, scoring: 4, setPieces: 6 } });
  const sp = makePlayer('sp', { experience: 6, leadership: 4, skills: { defending: 6, scoring: 10, setPieces: 15 } });

  assert.equal(calculateCaptainScore(cap), 10 * 3 + 7 * 2);
  const rankedCaps = rankCaptainCandidates([gk, cap, sp]);
  assert.equal(rankedCaps[0].player.id, 'cap');

  // Leadership 7 => factor = 1 - (7-7)/20 = 1.0 => (5+10+6 + 10) / 4 = 7.75
  assert.equal(calculateTeamExperience([gk, cap, sp], cap), 7.75);

  const rankedSp = rankSetPiecesCandidates([gk, cap, sp]);
  assert.equal(rankedSp[0].player.id, 'sp');
  // Official penalty formula: 1.5*exp + 0.7*sp + 0.3*scoring (* 1.1 if Technical)
  // sp: 1.5*6 + 0.7*15 + 0.3*10 = 9 + 10.5 + 3 = 22.5
  assert.equal(rankedSp[0].penaltyScore, 22.5);
  const techSp = makePlayer('tsp', { experience: 6, specialty: 'technical', skills: { scoring: 10, setPieces: 15 } });
  assert.equal(rankSetPiecesCandidates([techSp])[0].penaltyScore, 24.75);

  const isp = calculateIndirectSetPieces(
    [gk, cap, sp],
    [
      { playerId: 'gk', position: 'keeper', order: 'normal' },
      { playerId: 'cap', position: 'centralDefender', order: 'normal' },
      { playerId: 'sp', position: 'centralForward', order: 'normal' },
    ],
    'sp'
  );
  // avg outfield scoring = (4+10)/2 = 7, avg outfield SP = (6+15)/2 = 10.5, taker SP = 15
  // ISP Attack = 0.5*7 + 0.3*10.5 + 0.09*15 = 3.5 + 3.15 + 1.35 = 8.0
  assert.equal(isp.attack, 8.0);
  // avg outfield defending = (8+6)/2 = 7, avg SP = 10.5, gk SP = 6, gk Keeper = 12
  // ISP Defense = 0.4*7 + 0.3*10.5 + 0.1*6 + 0.08*12 = 2.8 + 3.15 + 0.6 + 0.96 = 7.51 -> 7.5
  assert.equal(isp.defense, 7.5);
});

test('Weather & SE Synergy evaluates Sunny/Rain impacts and corner threat accurately', () => {
  const tech = makePlayer('t', { specialty: 'technical', skills: { setPieces: 12 } });
  const pow = makePlayer('p', { specialty: 'powerful' });
  const quick = makePlayer('q', { specialty: 'quick' });
  const head = makePlayer('h', { specialty: 'head' });

  const sunny = evaluateWeatherAndSynergy([tech, pow, quick, head], 'sunny');
  assert.equal(sunny.positiveCount, 1); // technical +5%
  assert.equal(sunny.negativeCount, 2); // powerful -5%, quick -5%
  assert.equal(sunny.hasHeadDefense, true);
  assert.equal(sunny.hasQuickDefense, true);

  const rain = evaluateWeatherAndSynergy([tech, pow, quick, head], 'rain');
  assert.equal(rain.positiveCount, 1); // powerful +5%
  assert.equal(rain.negativeCount, 2); // technical -5%, quick -5%

  const cloudy = evaluateWeatherAndSynergy([tech, pow, quick, head], 'partlyCloudy');
  assert.equal(cloudy.impacts.length, 0);
});

test('Objective-based Auto-Optimize boosts target sector over balanced assignment', () => {
  const squad = [
    makePlayer('p1', { skills: { defending: 10, playmaking: 9, scoring: 2 } }),
    makePlayer('p2', { skills: { defending: 4, playmaking: 11, scoring: 4 } }),
    makePlayer('p3', { skills: { defending: 2, playmaking: 8, scoring: 10 } }),
    makePlayer('p4', { skills: { defending: 11, playmaking: 2, scoring: 2 } }),
  ];
  const slots: { position: Position }[] = [
    { position: 'centralDefender' },
    { position: 'innerMidfield' },
    { position: 'centralForward' },
  ];

  const maxMid = optimizeLineupByObjective(squad, slots, { objective: 'maxMidfield' });
  const maxDef = optimizeLineupByObjective(squad, slots, { objective: 'maxDefense' });

  const midRatings = calculateTeamRatings(squad, maxMid);
  const defRatings = calculateTeamRatings(squad, maxDef);

  assert.ok(midRatings.midfield > defRatings.midfield, 'maxMidfield should yield higher midfield than maxDefense');
  assert.ok(defRatings.centralDefense > midRatings.centralDefense, 'maxDefense should yield higher defense than maxMidfield');
});

test('Injury Healing Estimator scales with medic level, age, resilient specialty and TSI formula', () => {
  const young = makePlayer('y', { age: 19, injuryLevel: 3 });
  const old = makePlayer('o', { age: 33, injuryLevel: 3 });
  const resilient = makePlayer('r', { age: 19, injuryLevel: 3, specialty: 'regainer' });
  const ancient = makePlayer('a', { age: 40, injuryLevel: 2 });

  const noMedic = estimatePlayerHealing(young, 0);
  const maxMedic = estimatePlayerHealing(young, 5);
  const oldEst = estimatePlayerHealing(old, 0);
  const resEst = estimatePlayerHealing(resilient, 0);
  const ancientEst = estimatePlayerHealing(ancient, 5);

  assert.ok(maxMedic.daysToHealthy < noMedic.daysToHealthy, 'Level 5 medic speeds up healing');
  assert.ok(noMedic.daysToHealthy < oldEst.daysToHealthy, 'Younger player heals faster than older player');
  assert.ok(resEst.daysToHealthy <= noMedic.daysToHealthy, 'Resilient player heals faster');
  assert.equal(ancientEst.permanent, true);

  // TSI drops from 10000 to 7500 => 10 * (1 - 0.75) = 2.50 weeks
  assert.equal(estimateExactInjuryFromTsi(10000, 7500), 2.5);
});
