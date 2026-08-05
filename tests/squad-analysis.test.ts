import assert from 'node:assert/strict';
import test from 'node:test';
import { assessReleaseCandidates } from '../src/lib/squad-analysis';
import type { Player } from '../src/types/hattrick';

function player(id: string, overrides: Partial<Player> = {}): Player {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 23,
    ageDays: 0,
    tsi: 5000,
    salary: 1000,
    form: 7,
    experience: 5,
    leadership: 3,
    loyalty: 10,
    motherClubBonus: false,
    skills: {
      stamina: 7,
      keeper: 1,
      defending: 7,
      playmaking: 7,
      winger: 7,
      passing: 6,
      scoring: 7,
      setPieces: 4,
    },
    specialty: 'quick',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
  };
}

test('ranks a weak, older, expensive player as the first release candidate', () => {
  const weak = player('weak', {
    age: 33,
    tsi: 100,
    salary: 8000,
    form: 3,
    experience: 2,
    specialty: 'none',
    skills: {
      stamina: 4,
      keeper: 1,
      defending: 2,
      playmaking: 2,
      winger: 2,
      passing: 2,
      scoring: 2,
      setPieces: 2,
    },
  });
  const roster = [
    weak,
    player('strong-1'),
    player('strong-2', { age: 20, tsi: 9000 }),
    player('strong-3', { form: 8 }),
    player('strong-4', { experience: 8 }),
  ];

  const assessments = assessReleaseCandidates(roster);
  assert.equal(assessments[0].player.id, 'weak');
  assert.equal(assessments[0].recommendation, 'release');
  assert.ok(assessments[0].reasons.some((reason) => reason.toLowerCase().includes('wage')));
});

test('scores remain bounded and recommendations are ordered worst first', () => {
  const assessments = assessReleaseCandidates([
    player('one'),
    player('two', { age: 29, form: 4 }),
    player('three', { injuryLevel: 3 }),
  ]);

  assert.ok(assessments.every(({ retentionScore }) => retentionScore >= 0 && retentionScore <= 100));
  assert.deepEqual(
    assessments.map(({ retentionScore }) => retentionScore),
    [...assessments.map(({ retentionScore }) => retentionScore)].sort((a, b) => a - b)
  );
});

test('small squad (2 players) still produces review recommendations', () => {
  const assessments = assessReleaseCandidates([player('a'), player('b', { age: 33, form: 3 })]);
  assert.equal(assessments.length, 2);
  // With 2 players, the weaker one should get 'review' even though releaseSlots = 0
  assert.equal(assessments[0].recommendation, 'review');
});
