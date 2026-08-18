import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHattrickXML, parseHattrickData } from '../src/lib/parser';

// Minimal DOMParser shim so the browser-oriented XML parser can run under
// Node. It supports exactly what parseHattrickXML uses: parseFromString,
// querySelector('parsererror'), querySelectorAll('Player') and per-node
// querySelector(tag).textContent.
class FakeElement {
  constructor(
    public tagName: string,
    public textContent: string,
    public children: FakeElement[] = []
  ) {}

  querySelector(selector: string): FakeElement | null {
    return this.children.find((child) => child.tagName === selector) ?? null;
  }
}

class FakeDocument {
  constructor(
    private players: FakeElement[],
    private hasError: boolean
  ) {}

  querySelector(selector: string): FakeElement | null {
    if (selector === 'parsererror' && this.hasError) {
      return new FakeElement('parsererror', 'error');
    }
    return null;
  }

  querySelectorAll(selector: string): { forEach: (cb: (el: FakeElement) => void) => void } {
    const list = selector === 'Player' ? this.players : [];
    return { forEach: (cb) => list.forEach(cb) };
  }
}

class FakeDOMParser {
  parseFromString(xml: string): FakeDocument {
    const players: FakeElement[] = [];
    const playerRegex = /<Player>([\s\S]*?)<\/Player>/g;
    let match: RegExpExecArray | null;
    while ((match = playerRegex.exec(xml))) {
      const body = match[1];
      const children: FakeElement[] = [];
      const tagRegex = /<(\w+)>([\s\S]*?)<\/\1>/g;
      let tagMatch: RegExpExecArray | null;
      while ((tagMatch = tagRegex.exec(body))) {
        children.push(new FakeElement(tagMatch[1], tagMatch[2]));
      }
      players.push(new FakeElement('Player', '', children));
    }
    return new FakeDocument(players, false);
  }
}

// Install the shim before any test calls parseHattrickXML (DOMParser is
// resolved at call time in the browser-oriented parser)
(globalThis as Record<string, unknown>).DOMParser = FakeDOMParser;

// Realistic sample following the CHPP players.xml schema
const CHPP_XML = `<?xml version="1.0" encoding="utf-8"?>
<HattrickData>
  <Players>
    <Player>
      <PlayerID>101</PlayerID>
      <FirstName>Marcus</FirstName>
      <LastName>Berg</LastName>
      <NickName>Max</NickName>
      <Age>25</Age>
      <AgeDays>45</AgeDays>
      <TSI>2500000</TSI>
      <Salary>45000</Salary>
      <PlayerForm>7</PlayerForm>
      <Experience>8</Experience>
      <Leadership>4</Leadership>
      <Loyalty>15</Loyalty>
      <MotherClubBonus>true</MotherClubBonus>
      <StaminaSkill>8</StaminaSkill>
      <KeeperSkill>1</KeeperSkill>
      <DefenderSkill>3</DefenderSkill>
      <PlaymakerSkill>4</PlaymakerSkill>
      <WingerSkill>2</WingerSkill>
      <PassingSkill>6</PassingSkill>
      <ScorerSkill>14</ScorerSkill>
      <SetPiecesSkill>5</SetPiecesSkill>
      <Specialty>2</Specialty>
      <InjuryLevel>-1</InjuryLevel>
      <Cards>1</Cards>
      <TransferListed>False</TransferListed>
    </Player>
    <Player>
      <PlayerID>102</PlayerID>
      <FirstName>Erik</FirstName>
      <LastName>Johansson</LastName>
      <Age>28</Age>
      <AgeDays>20</AgeDays>
      <TSI>1800000</TSI>
      <Salary>38000</Salary>
      <PlayerForm>8</PlayerForm>
      <Experience>10</Experience>
      <Leadership>6</Leadership>
      <Loyalty>18</Loyalty>
      <MotherClubBonus>false</MotherClubBonus>
      <StaminaSkill>9</StaminaSkill>
      <KeeperSkill>1</KeeperSkill>
      <DefenderSkill>14</DefenderSkill>
      <PlaymakerSkill>5</PlaymakerSkill>
      <WingerSkill>3</WingerSkill>
      <PassingSkill>5</PassingSkill>
      <ScorerSkill>2</ScorerSkill>
      <SetPiecesSkill>4</SetPiecesSkill>
      <Specialty>8</Specialty>
      <InjuryLevel>3</InjuryLevel>
      <Cards>2</Cards>
      <TransferListed>True</TransferListed>
    </Player>
    <Player>
      <PlayerID>103</PlayerID>
      <FirstName>Johan</FirstName>
      <LastName>Lindqvist</LastName>
      <Age>24</Age>
      <AgeDays>80</AgeDays>
      <TSI>2200000</TSI>
      <Salary>42000</Salary>
      <PlayerForm>7</PlayerForm>
      <Experience>7</Experience>
      <Leadership>3</Leadership>
      <Loyalty>12</Loyalty>
      <MotherClubBonus>true</MotherClubBonus>
      <StaminaSkill>9</StaminaSkill>
      <KeeperSkill>1</KeeperSkill>
      <DefenderSkill>4</DefenderSkill>
      <PlaymakerSkill>13</PlaymakerSkill>
      <WingerSkill>5</WingerSkill>
      <PassingSkill>10</PassingSkill>
      <ScorerSkill>3</ScorerSkill>
      <SetPiecesSkill>6</SetPiecesSkill>
      <Specialty>0</Specialty>
      <Cards>0</Cards>
      <TransferListed>False</TransferListed>
    </Player>
  </Players>
</HattrickData>`;

test('CHPP XML import maps all documented fields', () => {
  const players = parseHattrickXML(CHPP_XML);
  assert.equal(players.length, 3);

  const [berg, johansson, lindqvist] = players;

  assert.equal(berg.id, '101');
  assert.equal(berg.firstName, 'Marcus');
  assert.equal(berg.lastName, 'Berg');
  assert.equal(berg.nickname, 'Max');
  assert.equal(berg.age, 25);
  assert.equal(berg.ageDays, 45);
  assert.equal(berg.tsi, 2500000);
  assert.equal(berg.salary, 45000);
  assert.equal(berg.form, 7);
  assert.equal(berg.experience, 8);
  assert.equal(berg.leadership, 4);
  assert.equal(berg.loyalty, 15);
  assert.equal(berg.motherClubBonus, true);
  assert.deepEqual(berg.skills, {
    stamina: 8,
    keeper: 1,
    defending: 3,
    playmaking: 4,
    winger: 2,
    passing: 6,
    scoring: 14,
    setPieces: 5,
  });
  assert.equal(berg.specialty, 'quick'); // Specialty 2
  assert.equal(berg.injuryLevel, -1); // healthy stays healthy
  assert.equal(berg.cards, 1);
  assert.equal(berg.transferListed, false);
  assert.equal(johansson.specialty, 'support'); // Specialty 8
  assert.equal(lindqvist.specialty, 'none'); // Specialty 0
});

test('CHPP XML import keeps injury and suspension status', () => {
  const players = parseHattrickXML(CHPP_XML);
  const johansson = players[1];

  assert.equal(johansson.injuryLevel, 3); // 3 weeks injured
  assert.equal(johansson.cards, 2); // suspended
  assert.equal(johansson.transferListed, true);
  assert.equal(johansson.motherClubBonus, false);
});

test('CHPP XML import treats a missing InjuryLevel as healthy', () => {
  const players = parseHattrickXML(CHPP_XML);
  const lindqvist = players[2];

  assert.equal(lindqvist.injuryLevel, -1);
});

test('auto-detect picks the XML format', () => {
  const players = parseHattrickData(CHPP_XML);
  assert.equal(players.length, 3);
  assert.equal(players[0].lastName, 'Berg');
});
