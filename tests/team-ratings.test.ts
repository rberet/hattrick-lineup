import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTeamRatings, calculateEffectiveTeamRatings } from '../src/lib/ratings';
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
    experience: 1, // exp=1 => 0 xp bonus for clean baseline math
    leadership: 4,
    loyalty: 0,
    motherClubBonus: false,
    specialty: 'none',
    injuryLevel: -1,
    cards: 0,
    transferListed: false,
    ...overrides,
    skills: {
      stamina: 9, // stamina=9 (formidable) => 1.0 factor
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

test('keeper defensive rating combines Goalkeeping and Defending per official wiki', () => {
  const gk = player('gk', { skills: { keeper: 10, defending: 2 } });
  const ratings = calculateTeamRatings([gk], [slot('keeper', 'gk')]);

  // Official wiki: central 87% GK + 35% Def; each side 61% GK + 25% Def, then ÷ 4
  approx(ratings.centralDefense, (0.87 * 10 + 0.35 * 2) / 4);
  approx(ratings.rightDefense, (0.61 * 10 + 0.25 * 2) / 4);
  approx(ratings.leftDefense, (0.61 * 10 + 0.25 * 2) / 4);
  approx(ratings.midfield, 0);
});

test('overcrowding penalty applies per central group to all skills of that group', () => {
  const cd = (id: string) => player(id, { skills: { playmaking: 4, defending: 8 } });
  const im = (id: string) => player(id, { skills: { playmaking: 10, defending: 4 } });

  const twoCd = calculateTeamRatings(
    [cd('a'), cd('b')],
    [slot('rightCentralDefender', 'a'), slot('centralDefender', 'b')]
  );
  const threeCd = calculateTeamRatings(
    [cd('a'), cd('b'), cd('c')],
    [
      slot('rightCentralDefender', 'a'),
      slot('centralDefender', 'b'),
      slot('leftCentralDefender', 'c'),
    ]
  );

  // 2 CD => −3.6% on CDs' midfield AND defense; 3 CD => −10%
  approx(twoCd.midfield, (2 * 0.236 * 4 * (1 - 0.036)) / 4);
  approx(twoCd.centralDefense, (2 * 1.0 * 8 * (1 - 0.036)) / 4);
  approx(threeCd.midfield, (3 * 0.236 * 4 * (1 - 0.1)) / 4);
  approx(threeCd.centralDefense, (3 * 1.0 * 8 * (1 - 0.1)) / 4);

  // Adding 2 CDs must NOT penalize an IM's midfield contribution
  const loneIm = calculateTeamRatings([im('m1')], [slot('innerMidfield', 'm1')]);
  const imPlusTwoCd = calculateTeamRatings(
    [im('m1'), cd('a'), cd('b')],
    [slot('innerMidfield', 'm1'), slot('rightCentralDefender', 'a'), slot('leftCentralDefender', 'b')]
  );
  approx(imPlusTwoCd.midfield, loneIm.midfield + twoCd.midfield);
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
  approx(healthyOnly.midfield, (0.236 * 4) / 4);
});

test('keeper loyalty, mother-club bonus and experience apply to defensive contribution', () => {
  const base = player('base', { skills: { keeper: 10, defending: 0 } });
  const loyal = player('loyal', { skills: { keeper: 10, defending: 0 }, loyalty: 20, motherClubBonus: true });
  const experienced = player('exp', { skills: { keeper: 10, defending: 0 }, experience: 10 });

  const baseRatings = calculateTeamRatings([base], [slot('keeper', 'base')]);
  const loyalRatings = calculateTeamRatings([loyal], [slot('keeper', 'loyal')]);
  const expRatings = calculateTeamRatings([experienced], [slot('keeper', 'exp')]);

  // loyalty 20 → +1 level, mother club → +0.5: effective keeper 11.5, effective defending 1.5
  assert.ok(loyalRatings.centralDefense > baseRatings.centralDefense);
  approx(loyalRatings.centralDefense, (0.87 * 11.5 + 0.35 * 1.5) / 4);

  // experience 10 → log10(10) * 4/3 = +4/3 skill levels
  const xpBonus = 4 / 3;
  approx(expRatings.centralDefense, (0.87 * (10 + xpBonus) + 0.35 * xpBonus) / 4);
});

test('coach play styles and tactics match official Hattrick modifiers', () => {
  const base = {
    midfield: 10,
    rightDefense: 10,
    centralDefense: 10,
    leftDefense: 10,
    rightAttack: 10,
    centralAttack: 10,
    leftAttack: 10,
  };

  const defCoach = calculateEffectiveTeamRatings(base, 'normal', 'defensive').ratings;
  assert.equal(defCoach.centralDefense, 11.4); // +14%
  assert.equal(defCoach.centralAttack, 9.2); // -8% (not -14%)

  const offCoach = calculateEffectiveTeamRatings(base, 'normal', 'offensive').ratings;
  assert.equal(offCoach.centralAttack, 10.8); // +8%
  assert.equal(offCoach.centralDefense, 8.9); // -11% (not -8%)

  const aim = calculateEffectiveTeamRatings(base, 'attackInTheMiddle', 'neutral').ratings;
  assert.equal(aim.leftDefense, 9.0);
  assert.equal(aim.rightDefense, 9.0);
  assert.equal(aim.centralDefense, 10.0);
  assert.equal(aim.centralAttack, 10.0); // AIM redirects chances, does not inflate attack rating

  const aow = calculateEffectiveTeamRatings(base, 'attackOnWings', 'neutral').ratings;
  assert.equal(aow.centralDefense, 9.0);
  assert.equal(aow.leftDefense, 10.0);
  assert.equal(aow.rightAttack, 10.0);

  const pc = calculateEffectiveTeamRatings(base, 'playCreatively', 'neutral').ratings;
  assert.equal(pc.centralDefense, 9.3); // 10 * 0.925 = 9.25 -> 9.3
});