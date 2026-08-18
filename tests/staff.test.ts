import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STAFF_MAX_HIRE,
  STAFF_TOTAL_LIMIT,
  STAFF_WAGE,
  MEDIC_RECOVERY_BONUS,
  MEDIC_RISK_REDUCTION,
  ASSISTANT_COACH_TRAINING_BONUS,
  recommendStaff,
  recommendHirePlan,
  combinedAssistantCoachBonus,
  effectiveRecoverySpeed,
  effectiveInjuryRiskReduction,
  totalStaffWage,
  medicRecommendation,
  assistantCoachRecommendation,
  financialDirectorRecommendation,
  type HiredStaff,
} from '../src/lib/staff';
import type { Player } from '../src/types/hattrick';

function player(id: string, overrides: Partial<Player> = {}): Player {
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
    skills: {
      stamina: 6,
      keeper: 1,
      defending: 3,
      playmaking: 3,
      winger: 3,
      passing: 3,
      scoring: 3,
      setPieces: 3,
    },
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
  };
}

test('wages double every level and match the official 1-week table', () => {
  assert.equal(STAFF_WAGE[1], 2115);
  assert.equal(STAFF_WAGE[2], 4230);
  assert.equal(STAFF_WAGE[5], 33840);
  assert.equal(STAFF_WAGE[2], STAFF_WAGE[1] * 2);
  assert.equal(STAFF_WAGE[4], STAFF_WAGE[3] * 2);
});

test('assistant coaches allow 2 hires, all others 1', () => {
  assert.equal(STAFF_MAX_HIRE.assistantCoach, 2);
  const others = Object.entries(STAFF_MAX_HIRE).filter(([type]) => type !== 'assistantCoach');
  for (const [, max] of others) {
    assert.equal(max, 1);
  }
});

test('total staff limit is 4', () => {
  assert.equal(STAFF_TOTAL_LIMIT, 4);
});

test('medic gives +20% recovery and -7.5% risk per level', () => {
  assert.equal(MEDIC_RECOVERY_BONUS[1], 0.2);
  assert.equal(MEDIC_RECOVERY_BONUS[5], 1.0);
  assert.equal(MEDIC_RISK_REDUCTION[1], 0.075);
  assert.equal(MEDIC_RISK_REDUCTION[5], 0.375);
});

test('assistant coach gives +3.5% training per level', () => {
  assert.equal(ASSISTANT_COACH_TRAINING_BONUS[1], 0.035);
  assert.equal(ASSISTANT_COACH_TRAINING_BONUS[5], 0.175);
});

test('medic recommendation escalates with injury severity', () => {
  const healthy = medicRecommendation([player('a')]);
  const mild = medicRecommendation([player('a', { injuryLevel: 4 })]);
  const severe = medicRecommendation([player('a', { injuryLevel: 12 })]);

  assert.equal(healthy.level, null);
  assert.equal(healthy.priority, 'low');

  assert.ok(mild.level !== null && mild.level >= 4);
  assert.equal(mild.priority, 'high');

  assert.equal(severe.level, 5);
  assert.equal(severe.priority, 'high');
});

test('assistant coach recommendation prioritises young squads', () => {
  const young = assistantCoachRecommendation([
    player('a', { age: 18 }),
    player('b', { age: 20 }),
  ]);
  const old = assistantCoachRecommendation([player('a', { age: 32 })]);

  assert.equal(young.priority, 'high');
  assert.equal(old.priority, 'medium');
});

test('financial director escalates with cash balance', () => {
  const broke = financialDirectorRecommendation(5_000_000);
  const rich = financialDirectorRecommendation(22_000_000);

  assert.equal(broke.priority, 'low');
  assert.equal(rich.level, 5);
  assert.equal(rich.priority, 'high');
});

test('recommendStaff sorts by priority and returns all six types', () => {
  const recs = recommendStaff({
    players: [player('a', { injuryLevel: 6 })],
    cash: 21_000_000,
  });

  assert.equal(recs.length, 6);
  const priorities = recs.map((rec) => rec.priority);
  const order = { high: 3, medium: 2, low: 1 } as const;
  for (let i = 1; i < priorities.length; i++) {
    assert.ok(order[priorities[i - 1]] >= order[priorities[i]], 'sorted by priority');
  }
});

test('combined assistant coach bonus sums both coaches', () => {
  const hired: HiredStaff[] = [
    { id: 'c1', type: 'assistantCoach', level: 4 },
    { id: 'c2', type: 'assistantCoach', level: 3 },
  ];
  const bonus = combinedAssistantCoachBonus(hired);
  assert.ok(Math.abs(bonus - (0.14 + 0.105)) < 1e-9);
});

test('medic effective effects reflect only hired medics', () => {
  const hired: HiredStaff[] = [
    { id: 'm1', type: 'medic', level: 3 },
    { id: 'c1', type: 'assistantCoach', level: 2 },
  ];
  assert.equal(effectiveRecoverySpeed(hired), 0.6);
  assert.equal(effectiveInjuryRiskReduction(hired), 0.225);
});

test('total staff wage sums all hired staff', () => {
  const hired: HiredStaff[] = [
    { id: 'm1', type: 'medic', level: 3 },
    { id: 'c1', type: 'formCoach', level: 2 },
  ];
  assert.equal(totalStaffWage(hired), STAFF_WAGE[3] + STAFF_WAGE[2]);
});
test('recommendHirePlan returns 4 slots: 2 assistant coaches + 1 medic + 1 specialist', () => {
  const plan = recommendHirePlan({ players: [player('a')], cash: 5_000_000 });

  assert.equal(plan.entries.length, 4);
  assert.equal(plan.slotsUsed, 4);

  const byType: Record<string, number> = {};
  for (const entry of plan.entries) {
    byType[entry.type] = (byType[entry.type] ?? 0) + 1;
  }
  assert.equal(byType.assistantCoach, 2);
  assert.equal(byType.medic, 1);
  assert.equal(Object.keys(byType).length, 3, 'one other specialist fills the fourth slot');
});

test('recommendHirePlan escalates the medic level with injuries', () => {
  const healthy = recommendHirePlan({ players: [player('a')], cash: undefined });
  const injured = recommendHirePlan({ players: [player('a', { injuryLevel: 12 })], cash: undefined });

  const healthyMedic = healthy.entries.find((e) => e.type === 'medic')!;
  const injuredMedic = injured.entries.find((e) => e.type === 'medic')!;
  assert.ok(injuredMedic.level > healthyMedic.level, 'more injuries -> higher medic level');
});

test('recommendHirePlan picks a financial director as the 4th slot when cash is high', () => {
  const plan = recommendHirePlan({ players: [player('a')], cash: 22_000_000 });
  const types = plan.entries.map((e) => e.type);
  assert.ok(types.includes('financialDirector'), 'rich club gets a financial director');
});

test('recommendHirePlan totalWage equals the sum of entry wages', () => {
  const plan = recommendHirePlan({ players: [player('a')], cash: 10_000_000 });
  const sum = plan.entries.reduce((acc, e) => acc + e.wage, 0);
  assert.equal(plan.totalWage, sum);
});
