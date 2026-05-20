import { Formation, Position } from '@/types/hattrick';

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
];

export const getFormationById = (id: string): Formation | undefined => {
  return FORMATIONS.find((f) => f.id === id);
};

export const POSITION_LABELS: Record<Position, string> = {
  keeper: 'Goalkeeper',
  rightBack: 'Right Wing Back',
  rightCentralDefender: 'Right Central Defender',
  centralDefender: 'Central Defender',
  leftCentralDefender: 'Left Central Defender',
  leftBack: 'Left Wing Back',
  rightWinger: 'Right Winger',
  rightInnerMidfield: 'Right Inner Midfielder',
  innerMidfield: 'Inner Midfielder',
  leftInnerMidfield: 'Left Inner Midfielder',
  leftWinger: 'Left Winger',
  rightForward: 'Right Forward',
  centralForward: 'Central Forward',
  leftForward: 'Left Forward',
};

export const POSITION_SHORT_LABELS: Record<Position, string> = {
  keeper: 'GK',
  rightBack: 'RWB',
  rightCentralDefender: 'RCD',
  centralDefender: 'CD',
  leftCentralDefender: 'LCD',
  leftBack: 'LWB',
  rightWinger: 'RW',
  rightInnerMidfield: 'RIM',
  innerMidfield: 'IM',
  leftInnerMidfield: 'LIM',
  leftWinger: 'LW',
  rightForward: 'RF',
  centralForward: 'CF',
  leftForward: 'LF',
};

export const ORDER_LABELS: Record<string, string> = {
  normal: 'Normal',
  offensive: 'Offensive',
  defensive: 'Defensive',
  towardsMiddle: 'Towards Middle',
  towardsWing: 'Towards Wing',
};

// Valid orders per position type in Hattrick
export function getValidOrdersForPosition(position: Position): string[] {
  if (position === 'keeper') return ['normal'];
  if (position === 'rightBack' || position === 'leftBack') {
    return ['normal', 'offensive', 'defensive', 'towardsMiddle'];
  }
  if (position === 'rightCentralDefender' || position === 'centralDefender' || position === 'leftCentralDefender') {
    return ['normal', 'offensive', 'towardsWing'];
  }
  if (position === 'rightWinger' || position === 'leftWinger') {
    return ['normal', 'offensive', 'defensive', 'towardsMiddle'];
  }
  if (position === 'rightInnerMidfield' || position === 'innerMidfield' || position === 'leftInnerMidfield') {
    return ['normal', 'offensive', 'defensive', 'towardsWing'];
  }
  if (position === 'rightForward' || position === 'centralForward' || position === 'leftForward') {
    return ['normal', 'defensive', 'towardsWing'];
  }
  return ['normal'];
}
