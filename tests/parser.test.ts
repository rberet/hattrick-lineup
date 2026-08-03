import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHattrickCSV, parseHattrickJSON } from '../src/lib/parser';

const headers = [
  'Državljanstvo',
  'Broj dresa',
  'Ime',
  'ID Igrača',
  'Trener',
  'Specijalnost',
  'Bonus matičnog kluba',
  'Povrede:',
  'Upozorenja',
  'Na transfer listi',
  'Godina',
  'Dana',
  'TSI',
  'Plata',
  'Sedmica u klubu',
  'Iskustvo',
  'Vodstvo',
  'Lojalnost',
  'Forma',
  'Izdržljivost',
  'Golman',
  'Odbrana',
  'Veza',
  'Krilo',
  'Dodavanje',
  'Napad',
  'Prekidi',
  'Datum posljednje utakmice',
  'Ocjena sa posljednje utakmice',
  'Pozicija na posljednjoj utakmici',
  'Kategorija',
];

test('maps every column from the localized player export', () => {
  const values = [
    'Bosna i Hercegovina', '10', 'Ivan Horvat', '123456', 'Da', 'Tehničar', '1', '+0', '1',
    'Da', '24', '37', '12340', '2450', '18', '6', '4', '12', '7', '8', '1', '6', '9', '7',
    '8', '5', '4', '17.07.2026.', '6.5', 'IM', 'Prvi tim',
  ];

  const [player] = parseHattrickCSV(`${headers.join(',')}\n${values.join(',')}`);

  assert.equal(player.id, '123456');
  assert.equal(player.firstName, 'Ivan');
  assert.equal(player.lastName, 'Horvat');
  assert.equal(player.nationality, 'Bosna i Hercegovina');
  assert.equal(player.shirtNumber, 10);
  assert.equal(player.coach, 'Da');
  assert.equal(player.isCoach, true);
  assert.equal(player.specialty, 'technical');
  assert.equal(player.motherClubBonus, true);
  assert.equal(player.injuryLevel, 0);
  assert.equal(player.cards, 1);
  assert.equal(player.transferListed, true);
  assert.equal(player.weeksInClub, 18);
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
  assert.equal(player.category, 'Prvi tim');
  assert.equal(player.positionRatings, undefined);
});

test('recognizes localized specialty names and preserves extended fields in JSON backups', () => {
  const baseValues = new Array(headers.length).fill('');
  baseValues[2] = 'Marko Glava';
  baseValues[3] = '2';
  baseValues[5] = 'Glavonja';
  const [player] = parseHattrickCSV(`${headers.join(',')}\n${baseValues.join(',')}`);
  assert.equal(player.specialty, 'head');

  const [restored] = parseHattrickJSON({ players: [{ ...player, lastMatchRating: 7.25 }] });
  assert.equal(restored.specialty, 'head');
  assert.equal(restored.lastMatchRating, 7.25);
  assert.equal(restored.nationality, player.nationality);
});
