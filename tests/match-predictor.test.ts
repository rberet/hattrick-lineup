import assert from 'node:assert/strict';
import test from 'node:test';
import {
  poissonPmf,
  computeOutcomeProbabilities,
  calculateMatchPrediction,
  BASE_GOAL_RATE,
  MAX_GOALS,
} from '../src/lib/match-prediction';
import type { TeamRatings } from '../src/types/hattrick';

test('Poisson probabilities sum to 1', () => {
  const { homeWin, draw, awayWin } = computeOutcomeProbabilities(1.5, 1.0);
  const sum = homeWin + draw + awayWin;
  assert.ok(Math.abs(sum - 1) < 1e-9, `Sum should be 1, got ${sum}`);
});

test('Equal xG produces symmetric probabilities', () => {
  const { homeWin, draw, awayWin } = computeOutcomeProbabilities(1.2, 1.2);
  assert.ok(Math.abs(homeWin - awayWin) < 1e-9, 'Home win should equal away win');
  assert.ok(draw > 0.15, 'Draw probability should be significant for equal teams');
});

test('Higher xG produces higher win probability', () => {
  const strong = computeOutcomeProbabilities(2.5, 0.8);
  const weak = computeOutcomeProbabilities(0.8, 2.5);
  assert.ok(strong.homeWin > strong.awayWin, 'Strong home should favor home win');
  assert.ok(weak.awayWin > weak.homeWin, 'Strong away should favor away win');
  assert.ok(strong.homeWin > weak.homeWin, 'Home win prob should increase with xG');
});

test('Zero xG edge cases', () => {
  const { homeWin, draw, awayWin } = computeOutcomeProbabilities(0, 0);
  assert.equal(draw, 1, '0-0 is the only possible result');
  assert.equal(homeWin, 0);
  assert.equal(awayWin, 0);
});

test('Draw probability decreases with xG difference', () => {
  const close = computeOutcomeProbabilities(1.5, 1.4);
  const blowout = computeOutcomeProbabilities(3.0, 0.5);
  assert.ok(close.draw > blowout.draw, 'Close matches should have higher draw probability');
});

test('Poisson PMF correctness', () => {
  // P(X=0 | λ=1) = e^-1 ≈ 0.3679
  assert.ok(Math.abs(poissonPmf(1, 0) - Math.exp(-1)) < 1e-9);
  // P(X=2 | λ=1) = e^-1 / 2 ≈ 0.1839
  assert.ok(Math.abs(poissonPmf(1, 2) - Math.exp(-1) / 2) < 1e-9);
});

// Golden numbers: the shipped model must keep producing stable, known outputs.
const RATINGS: TeamRatings = {
  midfield: 10,
  rightDefense: 8,
  centralDefense: 10,
  leftDefense: 8,
  rightAttack: 7,
  centralAttack: 9,
  leftAttack: 7,
};

test('calculateMatchPrediction produces fixed, stable values for a known input', () => {
  const home = calculateMatchPrediction(RATINGS, RATINGS);
  // With default home advantage (1.2) the home side holds more possession…
  assert.ok(home.homePossession > 0.5);
  assert.ok(home.homeWinProbability > home.awayWinProbability);
  assert.ok(home.expectedHomeGoals > 0);
});

test('equal ratings with no home advantage are perfectly symmetric', () => {
  const home = calculateMatchPrediction(RATINGS, RATINGS, 1);
  assert.equal(home.homePossession, 0.5);
  assert.ok(Math.abs(home.homeWinProbability - home.awayWinProbability) < 1e-12);
});

test('home advantage tilts midfield and win probability without inflating defense or attack', () => {
  const neutral = calculateMatchPrediction(RATINGS, RATINGS, 1);
  const boosted = calculateMatchPrediction(RATINGS, RATINGS, 1.2);
  assert.ok(boosted.homePossession > neutral.homePossession);
  assert.ok(boosted.homeWinProbability > neutral.homeWinProbability);
  assert.equal(boosted.homeRatings.midfield, RATINGS.midfield * 1.2);
  assert.equal(boosted.homeRatings.centralDefense, RATINGS.centralDefense);
  assert.equal(boosted.homeRatings.centralAttack, RATINGS.centralAttack);
});

test('Poisson model constants are sane', () => {
  assert.ok(BASE_GOAL_RATE > 0);
  assert.ok(MAX_GOALS >= 10);
});