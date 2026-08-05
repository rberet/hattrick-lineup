import assert from 'node:assert/strict';
import test from 'node:test';

// Re-implement the Poisson helpers here for testing (they are module-private in MatchPredictor)
// We test the statistical properties of the model, not the React component.

function poissonPmf(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 2; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

function computeOutcomeProbabilities(
  homeXG: number,
  awayXG: number,
  maxGoals: number = 10
): { homeWin: number; draw: number; awayWin: number } {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;

  for (let h = 0; h <= maxGoals; h++) {
    const pH = poissonPmf(homeXG, h);
    for (let a = 0; a <= maxGoals; a++) {
      const pA = poissonPmf(awayXG, a);
      const p = pH * pA;
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
    }
  }

  const total = homeWin + draw + awayWin;
  return { homeWin: homeWin / total, draw: draw / total, awayWin: awayWin / total };
}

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
