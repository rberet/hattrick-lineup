import assert from 'node:assert/strict';
import test from 'node:test';
import { generateLineupBBCode } from '../src/lib/bbcode';
import { generateSamplePlayers } from '../src/lib/sample-squad';
import type { Lineup } from '../src/types/hattrick';

function lineup(overrides: Partial<Lineup> = {}): Lineup {
  return {
    id: 'l1',
    name: 'First XI',
    formation: '442',
    players: [
      { playerId: '4', position: 'keeper', order: 'normal' },
      { playerId: '2', position: 'rightBack', order: 'normal' },
      { playerId: '1', position: 'centralForward', order: 'normal' },
    ],
    captain: '1',
    setPiecesTaker: '1',
    tacticType: 'normal',
    tacticSkill: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    matchInfo: {
      homeTeam: 'Home',
      awayTeam: 'Away',
      matchDate: '2026-05-01',
      matchTime: '20:00',
      matchId: '760914664',
    },
    ...overrides,
  };
}

test('lineup bbcode renders position codes, player ids and match header', () => {
  const matchInfo = {
    homeTeam: 'Home',
    awayTeam: 'Away',
    matchDate: '2026-05-01',
    matchTime: '20:00',
    matchId: '760914664',
  };
  const bbcode = generateLineupBBCode(generateSamplePlayers(), lineup(), {
    includeMatchHeader: true,
    includeReserves: true,
    includeCaptainAndSetPieces: true,
    matchInfo,
  });

  assert.ok(bbcode.includes('[b]GK[/b]'), 'keeper code is GK');
  assert.ok(bbcode.includes('[b]RWB[/b]'), 'right back code is RWB (not RB)');
  assert.ok(bbcode.includes('[playerid=4]'), 'keeper player id tag');
  assert.ok(bbcode.includes('[matchid=760914664]'), 'match id tag in header');
  assert.ok(bbcode.includes('Reserves'), 'reserves table included by default');
  assert.ok(bbcode.includes('Captain'), 'captain table included by default');
  assert.ok(bbcode.includes('Set Pieces'), 'set pieces table included by default');
});

test('options toggle reserves, captain/set-pieces and match header off', () => {
  const noReserves = generateLineupBBCode(generateSamplePlayers(), lineup(), {
    includeMatchHeader: false,
    includeReserves: false,
    includeCaptainAndSetPieces: false,
  });

  assert.ok(noReserves.includes('[b]GK[/b]'));
  assert.ok(!noReserves.includes('Reserves'), 'no reserves table');
  assert.ok(!noReserves.includes('Captain'), 'no captain table');
  assert.ok(!noReserves.includes('Set Pieces'), 'no set pieces table');
  assert.ok(!noReserves.includes('Home - Away'), 'no match header');
});

test('missing captain renders a placeholder dash', () => {
  const bbcode = generateLineupBBCode(generateSamplePlayers(), lineup({ captain: undefined, setPiecesTaker: undefined }));
  assert.ok(bbcode.includes('Captain'));
  assert.ok(bbcode.includes('-[/td]'), 'dash placeholder for empty captain');
});