import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTeamRatings } from '../src/lib/ratings';
import type { Player, LineupPlayer, Position, PlayerOrder } from '../src/types/hattrick';

function player(
  id: string,
  overrides: Partial<Omit<Player, 'skills'>> & { skills?: Partial<Player['skills']> } = {}
): Player {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    age: 24,
    ageDays: 0,
    tsi: 0,
    salary: 0,
    form: 8,
    experience: 6,
    leadership: 4,
    loyalty: 0,
    motherClubBonus: false,
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
    skills: {
      stamina: 8,
      keeper: 1,
      defending: 3,
      playmaking: 3,
      winger: 3,
      passing: 3,
      scoring: 3,
      setPieces: 3,
      ...overrides.skills,
    },
  };
}

function slot(position: Position, id: string, order: PlayerOrder = 'normal'): LineupPlayer {
  return { playerId: id, position, order };
}

const approx = (actual: number, expected: number) => {
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    `expected ${actual} ≈ ${expected} (diff ${Math.abs(actual - expected)})`
  );
};

test('keeper defensive rating uses Goalkeeping skill, not Defending', () => {
  const gk = player('gk', { skills: { keeper: 10, defending: 2 } });
  const ratings = calculateTeamRatings([gk], [slot('keeper', 'gk')]);

  // contribution: central 0.87 × 10, side 0.305 × 10, then ÷ 4 display scale
  approx(ratings.centralDefense, 0.87 * 10 / 4);
  approx(ratings.rightDefense, 0.305 * 10 / 4);
  approx(ratings.leftDefense, 0.305 * 10 / 4);
  approx(ratings.midfield, 0);
});

test('overcrowding penalty uses the 2↔3 threshold on midfield', () => {
  const cd = (id: string) => player(id, { skills: { playmaking: 4, defending: 8 } });

  const two = calculateTeamRatings(
    [cd('a'), cd('b')],
    [slot('rightCentralDefender', 'a'), slot('centralDefender', 'b')]
  );
  const three = calculateTeamRatings(
    [cd('a'), cd('b'), cd('c')],
    [
      slot('rightCentralDefender', 'a'),
      slot('centralDefender', 'b'),
      slot('leftCentralDefender', 'c'),
    ]
  );

  // raw midfield per CD = 0.236 × 4; 2 CD ⇒ −3.6%, 3 CD ⇒ −10%, then ÷ 4
  const raw2 = 2 * 0.236 * 4;
  const raw3 = 3 * 0.236 * 4;
  approx(two.midfield, raw2 * (1 - 0.036) / 4);
  approx(three.midfield, raw3 * (1 - 0.1) / 4);
});

test('injured and suspended players contribute nothing', () => {
  const healthy = player('h', { skills: { playmaking: 4, defending: 8 } });
  const injured = player('i', { injuryLevel: 2, skills: { playmaking: 4, defending: 8 } });
  const suspended = player('s', { cards: 2, skills: { playmaking: 4, defending: 8 } });

  const injuredOnly = calculateTeamRatings([injured], [slot('centralDefender', 'i')]);
  const suspendedOnly = calculateTeamRatings([suspended], [slot('centralDefender', 's')]);
  const healthyOnly = calculateTeamRatings([healthy], [slot('centralDefender', 'h')]);

  assert.equal(injuredOnly.midfield, 0);
  assert.equal(suspendedOnly.midfield, 0);
  approx(healthyOnly.midfield, 0.236 * 4 / 4);
});

test('keeper loyalty and mother-club bonus apply to the defensive contribution', () => {
  const base = player('base', { skills: { keeper: 10 } });
  const loyal = player('loyal', { skills: { keeper: 10 }, loyalty: 20, motherClubBonus: true });

  const baseRatings = calculateTeamRatings([base], [slot('keeper', 'base')]);
  const loyalRatings = calculateTeamRatings([loyal], [slot('keeper', 'loyal')]);

  // loyalty 20 → +1 level, mother club → +0.5: effective keeper 11.5 vs 10
  assert.ok(loyalRatings.centralDefense > baseRatings.centralDefense);
  approx(loyalRatings.centralDefense, (0.87 * 11.5) / 4);
});