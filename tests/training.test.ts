import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HATTRICK_TRAINING_TYPES,
  MODE_FACTOR,
  getAgeTrainingFactor,
  calculateWeeklyGain,
  estimateWeeksToTarget,
  inferPlayerRole,
  recommendIntensityPercent,
  recommendStaminaSharePercent,
  recommendSquadTraining,
  playersBenefiting,
  createTrainingBlock,
} from '../src/lib/training';
import type { Player } from '../src/types/hattrick';

function player(
  id: string,
  overrides: Omit<Partial<Player>, 'skills'> & { skills?: Partial<Player['skills']> } = {}
): Player {
  const skills = {
    stamina: 6,
    keeper: 1,
    defending: 3,
    playmaking: 3,
    winger: 3,
    passing: 3,
    scoring: 3,
    setPieces: 3,
    ...overrides.skills,
  };
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 20,
    ageDays: 0,
    tsi: 0,
    salary: 0,
    form: 7,
    experience: 6,
    leadership: 4,
    loyalty: 10,
    motherClubBonus: false,
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
    skills,
  };
}

test('there are exactly 11 Hattrick training types with the right ids', () => {
  assert.equal(HATTRICK_TRAINING_TYPES.length, 11);
  const ids = HATTRICK_TRAINING_TYPES.map((type) => type.id);
  assert.deepEqual(ids, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('focused, extended and combined modes map to real Hattrick types', () => {
  const byKey = Object.fromEntries(HATTRICK_TRAINING_TYPES.map((t) => [t.key, t]));
  assert.equal(byKey.playmaking.mode, 'focused');
  assert.equal(byKey.defendingExtended.mode, 'extended');
  assert.equal(byKey.scoringSetPieces.mode, 'combined');
  assert.equal(byKey.scoringSetPieces.mainSkill, 'scoring');
});

test('extended and combined training train slower than focused', () => {
  assert.ok(MODE_FACTOR.focused > MODE_FACTOR.extended);
  assert.ok(MODE_FACTOR.extended > MODE_FACTOR.combined);
});

test('younger players train faster than veterans', () => {
  assert.ok(getAgeTrainingFactor(17) > getAgeTrainingFactor(30));
});

test('weekly gain increases with intensity, drops with age, stamina share and mode, and ignores form', () => {
  const focused = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 15, age: 20, form: 7, mode: 'focused', skill: 'playmaking' });
  const lowForm = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 15, age: 20, form: 2, mode: 'focused', skill: 'playmaking' });
  const half = calculateWeeklyGain({ intensityPercent: 50, staminaSharePercent: 15, age: 20, mode: 'focused', skill: 'playmaking' });
  const highStamina = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 25, age: 20, mode: 'focused', skill: 'playmaking' });
  const extended = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 15, age: 20, mode: 'extended', skill: 'playmaking' });
  const keeper = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 15, age: 20, mode: 'focused', skill: 'keeper' });
  const defending = calculateWeeklyGain({ intensityPercent: 100, staminaSharePercent: 15, age: 20, mode: 'focused', skill: 'defending' });

  assert.equal(focused, lowForm, 'form must not affect training speed');
  assert.ok(focused > half, '100% intensity should beat 50%');
  assert.ok(focused > highStamina, 'higher stamina share reduces main skill gain');
  assert.ok(focused > extended, 'focused training should beat extended');
  assert.ok(keeper > defending, 'goalkeeping trains faster than defending');
});

test('estimateWeeksToTarget handles gaps, zero gain and closed gaps', () => {
  assert.equal(estimateWeeksToTarget(5, 8, 1), 3);
  assert.equal(estimateWeeksToTarget(8, 5, 1), 0);
  assert.equal(estimateWeeksToTarget(5, 8, 0), Number.POSITIVE_INFINITY);
});

test('inferPlayerRole recognizes the main roles', () => {
  assert.equal(inferPlayerRole(player('gk', { skills: { keeper: 10, defending: 4 } })), 'keeper');
  assert.equal(
    inferPlayerRole(player('im', { skills: { playmaking: 9, defending: 4, scoring: 4, winger: 4 } })),
    'innerMidfield'
  );
  assert.equal(
    inferPlayerRole(player('cd', { skills: { defending: 9, playmaking: 4, winger: 4, scoring: 5 } })),
    'centralDefender'
  );
  assert.equal(
    inferPlayerRole(player('fw', { skills: { scoring: 9, playmaking: 4, winger: 4, defending: 4 } })),
    'forward'
  );
});

test('intensity recommendation is bounded between 50 and 100', () => {
  const value = recommendIntensityPercent([player('a', { age: 35, form: 3 })]);
  assert.ok(value >= 50 && value <= 100, `intensity ${value} out of range`);
  assert.ok(value % 5 === 0, `intensity ${value} should round to 5s`);
});

test('stamina share rises when squad stamina is low', () => {
  const weak = recommendStaminaSharePercent([player('a', { skills: { stamina: 4 } })]);
  const strong = recommendStaminaSharePercent([player('a', { skills: { stamina: 9 } })]);
  assert.ok(weak > strong, 'weak stamina needs a larger share');
});

test('a forward-heavy squad is told to train scoring first', () => {
  const squad = [
    player('f1', { skills: { scoring: 6, winger: 4, playmaking: 4, defending: 3 } }),
    player('f2', { skills: { scoring: 5, winger: 4, playmaking: 3, defending: 3 } }),
  ];
  const recs = recommendSquadTraining(squad);
  assert.equal(recs[0].type.mainSkill, 'scoring');
  assert.equal(recs[0].priority, 'high');
});

test('ranking is sorted by usefulness and top is high priority', () => {
  const recs = recommendSquadTraining([
    player('im', { skills: { playmaking: 5, passing: 4, defending: 5, scoring: 3, winger: 3 } }),
  ]);
  assert.equal(recs[0].priority, 'high');
  for (let i = 1; i < recs.length; i++) {
    assert.ok(recs[i - 1].totalGap >= recs[i].totalGap, 'sorted by totalGap desc');
  }
});

test('playersBenefiting returns only players below the target for that skill', () => {
  const squad = [
    player('low', { skills: { playmaking: 5, passing: 4, defending: 5, scoring: 3, winger: 3 } }),
    player('high', { skills: { playmaking: 12, passing: 11, defending: 8, scoring: 6, winger: 6 } }),
    player('injured', { injuryLevel: 3, skills: { playmaking: 5, passing: 4, defending: 5, scoring: 3, winger: 3 } }),
  ];
  const type = HATTRICK_TRAINING_TYPES.find((t) => t.key === 'playmaking')!;
  const ids = playersBenefiting(squad, type).map((p) => p.id);
  assert.deepEqual(ids, ['low']);
});

test('createTrainingBlock snapshot carries the right settings', () => {
  const rec = recommendSquadTraining([
    player('im', { skills: { playmaking: 5, passing: 4, defending: 5, scoring: 3, winger: 3 } }),
  ])[0];
  const block = createTrainingBlock(rec);
  assert.equal(block.typeKey, rec.type.key);
  assert.equal(block.intensityPercent, rec.intensityPercent);
  assert.equal(block.staminaSharePercent, rec.staminaSharePercent);
  assert.ok(block.weeks >= 1);
});