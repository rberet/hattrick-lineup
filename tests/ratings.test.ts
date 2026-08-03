import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculatePlayerRating,
  getBestOrderForPosition,
  getPlayerSuitabilityScore,
  optimizeLineup,
} from '../src/lib/ratings';
import type { RatingContext } from '../src/lib/ratings';
import type { Player, PlayerOrder, Position } from '../src/types/hattrick';

function player(id: string, skills: Partial<Player['skills']>): Player {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 24,
    ageDays: 0,
    tsi: 0,
    salary: 0,
    form: 7,
    experience: 6,
    leadership: 4,
    loyalty: 10,
    motherClubBonus: false,
    skills: {
      stamina: 7,
      keeper: 1,
      defending: 3,
      playmaking: 3,
      winger: 3,
      passing: 3,
      scoring: 3,
      setPieces: 3,
      ...skills,
    },
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
  };
}

test('a true winger outranks a low-winger playmaker at normal winger order', () => {
  const winger = player('winger', { winger: 9, playmaking: 1, passing: 5 });
  const playmaker = player('playmaker', { winger: 3, playmaking: 9, passing: 5 });

  assert.ok(
    calculatePlayerRating(winger, 'rightWinger') >
      calculatePlayerRating(playmaker, 'rightWinger')
  );
});

test('tactic and play style modify the exact score displayed and optimized', () => {
  const candidate = player('wide', { winger: 9, passing: 8, scoring: 6 });
  const normal = calculatePlayerRating(candidate, 'rightWinger');
  const attackOnWings = calculatePlayerRating(candidate, 'rightWinger', 'offensive', {
    tacticType: 'attackOnWings',
    playStyle: 'offensive',
  });

  assert.ok(attackOnWings > normal);
  assert.equal(
    attackOnWings,
    getPlayerSuitabilityScore(candidate, 'rightWinger', 'offensive', {
      tacticType: 'attackOnWings',
      playStyle: 'offensive',
    })
  );
});

test('selected tactic and play style change the preferred individual order', () => {
  const balanced = player('balanced', {
    defending: 6,
    playmaking: 6,
    winger: 6,
    passing: 6,
    scoring: 6,
  });

  assert.equal(
    getBestOrderForPosition(balanced, 'rightWinger', { tacticType: 'attackInTheMiddle' }).order,
    'towardsMiddle'
  );
  assert.equal(
    getBestOrderForPosition(balanced, 'rightWinger', { playStyle: 'offensive' }).order,
    'offensive'
  );
});

test('optimizer returns the global maximum assignment without duplicate players', () => {
  const candidates = [
    player('utility', { defending: 8, playmaking: 8, passing: 7 }),
    player('defender', { defending: 10, playmaking: 3, passing: 4 }),
    player('midfielder', { defending: 4, playmaking: 10, passing: 7 }),
    player('forward', { scoring: 10, passing: 7, playmaking: 4 }),
  ];
  const slots = [
    { position: 'centralDefender' as Position },
    { position: 'innerMidfield' as Position },
    { position: 'centralForward' as Position },
  ];
  const context: RatingContext = { tacticType: 'counterAttacks', playStyle: 'neutral' };
  const optimized = optimizeLineup(candidates, slots, context);

  assert.equal(optimized.length, slots.length);
  assert.equal(new Set(optimized.map((entry) => entry.playerId)).size, slots.length);

  const optimizedScore = optimized.reduce((total, entry) => {
    const candidate = candidates.find((item) => item.id === entry.playerId)!;
    return total + getPlayerSuitabilityScore(candidate, entry.position, entry.order, context);
  }, 0);

  let bruteForceBest = Number.NEGATIVE_INFINITY;
  function search(slotIndex: number, used: Set<string>, score: number) {
    if (slotIndex === slots.length) {
      bruteForceBest = Math.max(bruteForceBest, score);
      return;
    }

    for (const candidate of candidates) {
      if (used.has(candidate.id)) continue;
      const { order, score: positionScore } = getBestOrderForPosition(
        candidate,
        slots[slotIndex].position,
        context
      );
      assert.ok(['normal', 'offensive', 'defensive', 'towardsMiddle', 'towardsWing'].includes(order as PlayerOrder));
      used.add(candidate.id);
      search(slotIndex + 1, used, score + positionScore);
      used.delete(candidate.id);
    }
  }

  search(0, new Set(), 0);
  assert.ok(Math.abs(optimizedScore - bruteForceBest) < 1e-9);
});
