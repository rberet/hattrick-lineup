import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHattrickCSV } from '../src/lib/parser';

// Simulate a CSV export in a language NOT covered by CSV_COLUMN_MAPPINGS.
// Headers are unrecognized (German), but column ORDER follows the canonical
// Hattrick export layout, so positional fallback must kick in.
const germanHeaders = [
  'Nationalität',
  'Trikotnummer',
  'Name',
  'SpielerID',
  'Trainer',
  'Spezialität',
  'Stammverein-Bonus',
  'Verletzungen',
  'Verwarnungen',
  'Auf der Transferliste',
  'Jahre',
  'Tage',
  'TSI',
  'Gehalt',
  'Wochen im Verein',
  'Erfahrung',
  'Führung',
  'Loyalität',
  'Form',
  'Ausdauer',
  'Torwart',
  'Verteidigung',
  'Spielaufbau',
  'Flügelspiel',
  'Passspiel',
  'Torschuss',
  'Standards',
  'Datum letztes Spiel',
  'Bewertung letztes Spiel',
  'Position letztes Spiel',
  'Kategorie',
];

test('positional fallback parses unrecognized-locale CSV by column order', () => {
  const row = [
    'Deutschland', '7', 'Hans Müller', '999888', '', 'Schnell', '1', '+0', '1',
    '', '24', '37', '12340', '2450', '18', '6', '4', '12', '7', '8', '1', '6', '9', '7',
    '8', '5', '4', '17.07.2026.', '6.5', 'IM', 'Erste Mannschaft',
  ];

  const [player] = parseHattrickCSV(`${germanHeaders.join(',')}\n${row.join(',')}`);

  assert.equal(player.id, '999888');
  assert.equal(player.firstName, 'Hans');
  assert.equal(player.lastName, 'Müller');
  assert.equal(player.nationality, 'Deutschland');
  assert.equal(player.shirtNumber, 7);
  assert.equal(player.specialty, 'quick', 'Schnell should map to quick');
  assert.equal(player.motherClubBonus, true);
  assert.equal(player.injuryLevel, 0);
  assert.equal(player.cards, 1);
  assert.equal(player.age, 24);
  assert.equal(player.ageDays, 37);
  assert.equal(player.tsi, 12340);
  assert.equal(player.salary, 2450);
  assert.equal(player.weeksInClub, 18);
  assert.equal(player.experience, 6);
  assert.equal(player.leadership, 4);
  assert.equal(player.loyalty, 12);
  assert.equal(player.form, 7);
  assert.deepEqual(player.skills, {
    stamina: 8,
    keeper: 1,
    defending: 6,
    playmaking: 9,
    winger: 7,
    passing: 8,
    scoring: 5,
    setPieces: 4,
  });
  assert.equal(player.lastMatchDate, '17.07.2026.');
  assert.equal(player.lastMatchRating, 6.5);
  assert.equal(player.lastMatchPosition, 'IM');
  assert.equal(player.category, 'Erste Mannschaft');
});

test('header-based mapping still takes priority for recognized locales', () => {
  // Bosnian headers - recognized, so positional fallback must NOT apply.
  // Shuffle columns to prove header names win over positions.
  const headers = ['Ime', 'ID Igrača', 'Godina', 'TSI'];
  const row = ['Test Igrač', '42', '30', '5000'];

  const [player] = parseHattrickCSV(`${headers.join(',')}\n${row.join(',')}`);
  assert.equal(player.id, '42');
  assert.equal(player.firstName, 'Test');
  assert.equal(player.lastName, 'Igrač');
  assert.equal(player.age, 30);
  assert.equal(player.tsi, 5000);
});
