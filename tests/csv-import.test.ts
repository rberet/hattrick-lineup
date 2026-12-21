import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseHattrickCSV } from '../src/lib/parser';

const csvPath = join(__dirname, '..', 'players_12_13_2026, 2_25_57 AM.csv');
const csv = readFileSync(csvPath, 'utf-8');

test('real CSV import: all players parsed with correct field coverage', () => {
  const players = parseHattrickCSV(csv);

  assert.equal(players.length, 23, 'Should parse all 23 players');

  const zanSitin = players.find((p) => p.id === '487203685')!;
  assert.ok(zanSitin, 'Žan Šitin should exist');
  assert.equal(zanSitin.firstName, 'Žan');
  assert.equal(zanSitin.lastName, 'Šitin');
  assert.equal(zanSitin.nationality, 'Njemačka');
  assert.equal(zanSitin.age, 27);
  assert.equal(zanSitin.ageDays, 27);
  assert.equal(zanSitin.tsi, 8640);
  assert.equal(zanSitin.salary, 3960);
  assert.equal(zanSitin.cards, 1);
  assert.equal(zanSitin.lastMatchDate, '25.11.2026.');
  assert.equal(zanSitin.lastMatchRating, 3);
  assert.equal(zanSitin.lastMatchPosition, 'SV');
  assert.equal(zanSitin.shirtNumber, undefined, 'Empty shirt number should be undefined');

  const kiavash = players.find((p) => p.id === '455564250')!;
  assert.equal(kiavash.specialty, 'unpredictable');
  assert.equal(kiavash.skills.defending, 10);

  const draganPaskov = players.find((p) => p.id === '513600386')!;
  assert.equal(draganPaskov.motherClubBonus, true);
  assert.equal(draganPaskov.loyalty, 20);
  assert.equal(draganPaskov.shirtNumber, 15);
  assert.equal(draganPaskov.weeksInClub, 21);

  const moritz = players.find((p) => p.id === '458469860')!;
  assert.equal(moritz.skills.keeper, 8);
  assert.equal(moritz.skills.scoring, 5);
  assert.equal(moritz.age, 36);

  const mateoMazurkijevic = players.find((p) => p.id === '482210666')!;
  assert.equal(mateoMazurkijevic.specialty, 'technical');

  // All players should have valid skills within 0-20
  for (const player of players) {
    for (const [skill, value] of Object.entries(player.skills)) {
      assert.ok(
        value >= 0 && value <= 20,
        `${player.firstName} ${player.lastName} skill ${skill}=${value} out of range`
      );
    }
    assert.ok(player.form >= 1 && player.form <= 8, `form in range`);
    assert.ok(player.injuryLevel >= -1, `injuryLevel >= -1`);
  }

  // No player should have positionRatings from this CSV (columns not present)
  for (const player of players) {
    assert.equal(player.positionRatings, undefined);
  }

  // weeksInClub and shirtNumber should be integers when present
  for (const player of players) {
    if (player.weeksInClub !== undefined) {
      assert.ok(Number.isInteger(player.weeksInClub), `weeksInClub integer for ${player.firstName}`);
    }
    if (player.shirtNumber !== undefined) {
      assert.ok(Number.isInteger(player.shirtNumber), `shirtNumber integer for ${player.firstName}`);
    }
  }
});
