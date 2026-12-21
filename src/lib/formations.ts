import { Formation, Position, PlayerOrder } from '@/types/hattrick';

// Common Hattrick formations with field positions
export const FORMATIONS: Formation[] = [
  {
    id: '352',
    name: '3-5-2',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightCentralDefender', x: 25, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 75, y: 22, label: 'CD' },
      { position: 'rightWinger', x: 10, y: 45, label: 'RW' },
      { position: 'rightInnerMidfield', x: 32, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 68, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 45, label: 'LW' },
      { position: 'rightForward', x: 35, y: 78, label: 'FW' },
      { position: 'leftForward', x: 65, y: 78, label: 'FW' },
    ],
  },
  {
    id: '343',
    name: '3-4-3',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightCentralDefender', x: 25, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 75, y: 22, label: 'CD' },
      { position: 'rightWinger', x: 10, y: 45, label: 'RW' },
      { position: 'rightInnerMidfield', x: 38, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 62, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 45, label: 'LW' },
      { position: 'rightForward', x: 25, y: 78, label: 'FW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
      { position: 'leftForward', x: 75, y: 78, label: 'FW' },
    ],
  },
  {
    id: '442',
    name: '4-4-2',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 12, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 37, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 63, y: 22, label: 'CD' },
      { position: 'leftBack', x: 88, y: 22, label: 'WB' },
      { position: 'rightWinger', x: 10, y: 50, label: 'RW' },
      { position: 'rightInnerMidfield', x: 38, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 62, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 50, label: 'LW' },
      { position: 'rightForward', x: 35, y: 78, label: 'FW' },
      { position: 'leftForward', x: 65, y: 78, label: 'FW' },
    ],
  },
  {
    id: '433',
    name: '4-3-3',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 12, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 37, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 63, y: 22, label: 'CD' },
      { position: 'leftBack', x: 88, y: 22, label: 'WB' },
      { position: 'rightInnerMidfield', x: 25, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 75, y: 50, label: 'IM' },
      { position: 'rightForward', x: 25, y: 78, label: 'FW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
      { position: 'leftForward', x: 75, y: 78, label: 'FW' },
    ],
  },
  {
    id: '451',
    name: '4-5-1',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 12, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 37, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 63, y: 22, label: 'CD' },
      { position: 'leftBack', x: 88, y: 22, label: 'WB' },
      { position: 'rightWinger', x: 10, y: 50, label: 'RW' },
      { position: 'rightInnerMidfield', x: 32, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 68, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 50, label: 'LW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
    ],
  },
  {
    id: '541',
    name: '5-4-1',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 10, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 30, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 70, y: 22, label: 'CD' },
      { position: 'leftBack', x: 90, y: 22, label: 'WB' },
      { position: 'rightWinger', x: 10, y: 50, label: 'RW' },
      { position: 'rightInnerMidfield', x: 38, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 62, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 50, label: 'LW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
    ],
  },
  {
    id: '532',
    name: '5-3-2',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 10, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 30, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 70, y: 22, label: 'CD' },
      { position: 'leftBack', x: 90, y: 22, label: 'WB' },
      { position: 'rightInnerMidfield', x: 25, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 75, y: 50, label: 'IM' },
      { position: 'rightForward', x: 35, y: 78, label: 'FW' },
      { position: 'leftForward', x: 65, y: 78, label: 'FW' },
    ],
  },
  {
    id: '253',
    name: '2-5-3',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightCentralDefender', x: 35, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 65, y: 22, label: 'CD' },
      { position: 'rightWinger', x: 10, y: 50, label: 'RW' },
      { position: 'rightInnerMidfield', x: 32, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 68, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 50, label: 'LW' },
      { position: 'rightForward', x: 25, y: 78, label: 'FW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
      { position: 'leftForward', x: 75, y: 78, label: 'FW' },
    ],
  },
  {
    id: '523',
    name: '5-2-3',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 10, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 30, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 70, y: 22, label: 'CD' },
      { position: 'leftBack', x: 90, y: 22, label: 'WB' },
      { position: 'rightInnerMidfield', x: 38, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 62, y: 50, label: 'IM' },
      { position: 'rightForward', x: 25, y: 78, label: 'FW' },
      { position: 'centralForward', x: 50, y: 78, label: 'FW' },
      { position: 'leftForward', x: 75, y: 78, label: 'FW' },
    ],
  },
  {
    id: '550',
    name: '5-5-0',
    slots: [
      { position: 'keeper', x: 50, y: 8, label: 'GK' },
      { position: 'rightBack', x: 10, y: 22, label: 'WB' },
      { position: 'rightCentralDefender', x: 30, y: 22, label: 'CD' },
      { position: 'centralDefender', x: 50, y: 22, label: 'CD' },
      { position: 'leftCentralDefender', x: 70, y: 22, label: 'CD' },
      { position: 'leftBack', x: 90, y: 22, label: 'WB' },
      { position: 'rightWinger', x: 10, y: 50, label: 'RW' },
      { position: 'rightInnerMidfield', x: 32, y: 50, label: 'IM' },
      { position: 'innerMidfield', x: 50, y: 50, label: 'IM' },
      { position: 'leftInnerMidfield', x: 68, y: 50, label: 'IM' },
      { position: 'leftWinger', x: 90, y: 50, label: 'LW' },
    ],
  },
];

export const getFormationById = (id: string): Formation | undefined => {
  return FORMATIONS.find((f) => f.id === id);
};

// Valid orders per position type in Hattrick.
// Official rule: middle slots (centralDefender, innerMidfield, centralForward)
// cannot be ordered towardsWing because they have no assigned flank.
export function getValidOrdersForPosition(position: Position): PlayerOrder[] {
  if (position === 'keeper') return ['normal'];
  if (position === 'rightBack' || position === 'leftBack') {
    return ['normal', 'offensive', 'defensive', 'towardsMiddle'];
  }
  if (position === 'centralDefender') {
    return ['normal', 'offensive'];
  }
  if (position === 'rightCentralDefender' || position === 'leftCentralDefender') {
    return ['normal', 'offensive', 'towardsWing'];
  }
  if (position === 'rightWinger' || position === 'leftWinger') {
    return ['normal', 'offensive', 'defensive', 'towardsMiddle'];
  }
  if (position === 'innerMidfield') {
    return ['normal', 'offensive', 'defensive'];
  }
  if (position === 'rightInnerMidfield' || position === 'leftInnerMidfield') {
    return ['normal', 'offensive', 'defensive', 'towardsWing'];
  }
  if (position === 'centralForward') {
    return ['normal', 'defensive'];
  }
  if (position === 'rightForward' || position === 'leftForward') {
    return ['normal', 'defensive', 'towardsWing'];
  }
  return ['normal'];
}
