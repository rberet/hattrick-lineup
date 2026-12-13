import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORM_FACTOR_BY_LEVEL,
  STAMINA_FACTOR_BY_LEVEL,
  factorFromTable,
} from '../src/lib/skill-factors';
import { getFormTrainingFactor } from '../src/lib/training';

test('form factor table matches the wiki values (1=disastrous … 8=excellent)', () => {
  assert.equal(FORM_FACTOR_BY_LEVEL[1], 0.33);
  assert.equal(FORM_FACTOR_BY_LEVEL[2], 0.46);
  assert.equal(FORM_FACTOR_BY_LEVEL[3], 0.6);
  assert.equal(FORM_FACTOR_BY_LEVEL[4], 0.72);
  assert.equal(FORM_FACTOR_BY_LEVEL[5], 0.82);
  assert.equal(FORM_FACTOR_BY_LEVEL[6], 0.9);
  assert.equal(FORM_FACTOR_BY_LEVEL[7], 0.96);
  assert.equal(FORM_FACTOR_BY_LEVEL[8], 1.0);
});

test('stamina factor table matches the official wiki 90-min average curve (1..9)', () => {
  assert.equal(STAMINA_FACTOR_BY_LEVEL[1], 0.65);
  assert.equal(STAMINA_FACTOR_BY_LEVEL[2], 0.7);
  assert.equal(STAMINA_FACTOR_BY_LEVEL[5], 0.88);
  assert.equal(STAMINA_FACTOR_BY_LEVEL[7], 0.97);
  assert.equal(STAMINA_FACTOR_BY_LEVEL[8], 0.99);
  assert.equal(STAMINA_FACTOR_BY_LEVEL[9], 1.0);
  // Form and stamina curves are intentionally different on the wiki.
  assert.notEqual(FORM_FACTOR_BY_LEVEL[4], STAMINA_FACTOR_BY_LEVEL[4]);
});

test('factorFromTable interpolates fractional levels and clamps to table bounds', () => {
  assert.equal(factorFromTable(FORM_FACTOR_BY_LEVEL, 4), 0.72);
  assert.ok(Math.abs(factorFromTable(FORM_FACTOR_BY_LEVEL, 4.5) - (0.72 + 0.82) / 2) < 1e-12);
  assert.equal(factorFromTable(FORM_FACTOR_BY_LEVEL, 0), factorFromTable(FORM_FACTOR_BY_LEVEL, 1));
  assert.equal(factorFromTable(FORM_FACTOR_BY_LEVEL, 9), factorFromTable(FORM_FACTOR_BY_LEVEL, 8));
  assert.equal(factorFromTable(STAMINA_FACTOR_BY_LEVEL, 9), 1.0);
  assert.equal(factorFromTable(STAMINA_FACTOR_BY_LEVEL, 10), 1.0);
});

test('getFormTrainingFactor now uses the authoritative wiki table', () => {
  // Previously the training module used a linear approximation (0.43/0.53/0.63…)
  // that understated progress for forms 2-6.
  assert.equal(getFormTrainingFactor(2), 0.46);
  assert.equal(getFormTrainingFactor(4), 0.72);
  assert.equal(getFormTrainingFactor(6), 0.9);
  assert.equal(getFormTrainingFactor(8), 1.0);
});