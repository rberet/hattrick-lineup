import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateWeeklyGain,
  estimateWeeksToTarget,
  inferPlayerRole,
  analyzePlayerForTraining,
  getSquadRecommendations,
  generateTrainingPlan,
  getAgeTrainingFactor,
  TRAINING_TO_SKILL,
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

test('younger players train faster than veterans', () => {
  assert.ok(getAgeTrainingFactor(17) > getAgeTrainingFactor(30));
  assert.equal(getAgeTrainingFactor(17), 1.5);
  assert.equal(getAgeTrainingFactor(30), 0.55);
});

test('weekly gain increases with intensity and is lower with age', () => {
  const full = calculateWeeklyGain(10, 20, 7, 6, false);
  const half = calculateWeeklyGain(5, 20, 7, 6, false);
  const old = calculateWeeklyGain(10, 35, 7, 6, false);

  assert.ok(full > half, '100% intensity should beat 50%');
  assert.ok(half > old, 'young players should gain faster than veterans');
  assert.ok(full > 0 && full < 0.5, 'gain stays within realistic bounds');
});

test('stamina training has a higher base speed than skill training', () => {
  const stamina = calculateWeeklyGain(10, 20, 7, 6, true);
  const skill = calculateWeeklyGain(10, 20, 7, 6, false);
  assert.ok(stamina > skill);
});

test('estimateWeeksToTarget handles gaps, zero gain and closed gaps', () => {
  assert.equal(estimateWeeksToTarget(5, 8, 1), 3);
  assert.equal(estimateWeeksToTarget(8, 5, 1), 0);
  assert.equal(estimateWeeksToTarget(5, 8, 0), Number.POSITIVE_INFINITY);
});

test('inferPlayerRole recognizes keepers, midfielders, defenders and forwards', () => {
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

test('a young forward is told to train scoring at high priority', () => {
  const rec = analyzePlayerForTraining(player('fw', { skills: { scoring: 6 } }));
  assert.ok(rec);
  assert.equal(rec.recommendedSkill, 'scoring');
  assert.equal(rec.targetLevel, 11);
  assert.equal(rec.priority, 'high');
  assert.equal(rec.recommendedIntensity, 10);
  assert.ok(rec.expectedWeeklyGain > 0);
});

test('a keeper is told to train goalkeeping', () => {
  const rec = analyzePlayerForTraining(
    player('gk', { skills: { keeper: 9, defending: 5, passing: 4, setPieces: 6 } })
  );
  assert.ok(rec);
  assert.equal(rec.recommendedSkill, 'goalkeeping');
});

test('injured or suspended players get no recommendation', () => {
  assert.equal(analyzePlayerForTraining(player('inj', { injuryLevel: 2 })), null);
  assert.equal(analyzePlayerForTraining(player('sus', { cards: 2 })), null);
});

test('veterans get a reduced training intensity', () => {
  const old = analyzePlayerForTraining(player('old', { age: 35, skills: { scoring: 5 } }));
  assert.ok(old);
  assert.ok(old.recommendedIntensity <= 5, `intensity ${old.recommendedIntensity} should be capped at 5`);
});

test('squad recommendations are sorted by priority and skip unavailable players', () => {
  const young = analyzePlayerForTraining(player('young', { skills: { scoring: 6 } }))!;
  const veteran = analyzePlayerForTraining(
    player('veteran', { age: 36, form: 4, skills: { scoring: 6 } })
  )!;

  const recs = getSquadRecommendations([
    player('veteran', { age: 36, form: 4, skills: { scoring: 6 } }),
    player('injured', { injuryLevel: 3, skills: { scoring: 4 } }),
    player('young', { skills: { scoring: 6 } }),
  ]);

  assert.equal(recs.length, 2);
  assert.equal(recs[0].priority, young.priority);
  assert.ok(recs[0].priority !== 'low', 'first recommendation should not be low priority');
  assert.ok(veteran.priority !== 'high', 'an old, out-of-form player should not be flagged high');
});

test('generateTrainingPlan produces a compact weekly routine', () => {
  const rec = analyzePlayerForTraining(player('fw', { skills: { scoring: 6 } }))!;
  const plan = generateTrainingPlan(rec);

  assert.equal(plan.playerId, 'fw');
  assert.equal(plan.skill, 'scoring');
  assert.equal(plan.status, 'active');
  assert.equal(plan.sessions.length, rec.sessionsPerWeek);
  assert.ok(plan.sessions.every((s) => s.day >= 0 && s.day <= 6));
  assert.ok(plan.sessions.every((s) => s.intensity === rec.recommendedIntensity));
  assert.ok(plan.weeks >= 1);
  assert.equal(plan.targetLevel, rec.targetLevel);
  assert.equal(plan.currentLevel, rec.currentLevel);
});

test('every training type maps to an existing player skill', () => {
  const reference = player('ref');
  for (const [training, skillKey] of Object.entries(TRAINING_TO_SKILL)) {
    assert.ok(skillKey in reference.skills, `${training} -> ${skillKey} must exist on Player`);
  }
});