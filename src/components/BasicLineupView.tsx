'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Player, Position, PlayerOrder, Lineup, TacticType, PlayStyle } from '@/types/hattrick';
import { POSITION_LABELS, ORDER_LABELS, getFormationById, getValidOrdersForPosition } from '@/lib/formations';
import { 
  getBestReserves, 
  ReserveCategory, 
  RESERVE_CATEGORY_LABELS,
  calculatePlayerRating 
} from '@/lib/ratings';
import { useAppStore } from '@/lib/store';
import { User } from 'lucide-react';

interface BasicLineupViewProps {
  lineupId: string;
  onPlayerSelect?: (position: Position) => void;
}

// Position definitions matching Hattrick's layout order (Croatian labels)
const LINEUP_POSITIONS = [
  { position: 'keeper' as Position, label: 'Golman' },
  { position: 'leftBack' as Position, label: 'Lijevi bočni' },
  { position: 'leftCentralDefender' as Position, label: 'Lijevi stoper' },
  { position: 'centralDefender' as Position, label: 'Srednji stoper' },
  { position: 'rightCentralDefender' as Position, label: 'Desni stoper' },
  { position: 'rightBack' as Position, label: 'Desni bočni' },
  { position: 'leftWinger' as Position, label: 'Lijevo krilo' },
  { position: 'leftInnerMidfield' as Position, label: 'Lijevi vezni' },
  { position: 'innerMidfield' as Position, label: 'Srednji vezni' },
  { position: 'rightInnerMidfield' as Position, label: 'Desni vezni' },
  { position: 'rightWinger' as Position, label: 'Desno krilo' },
  { position: 'leftForward' as Position, label: 'Lijevi napadač' },
  { position: 'centralForward' as Position, label: 'Srednji napadač' },
  { position: 'rightForward' as Position, label: 'Desni napadač' },
];

// Reserve categories with Croatian labels
const RESERVE_CATEGORIES: { key: ReserveCategory; label: string }[] = [
  { key: 'goalkeeper', label: 'Golman' },
  { key: 'defender', label: 'Odbrambeni' },
  { key: 'wingback', label: 'Bek' },
  { key: 'midfielder', label: 'Vezni' },
  { key: 'forward', label: 'Napadač' },
  { key: 'winger', label: 'Krilo' },
  { key: 'extra', label: 'Dodatna' },
];

// Order labels in Croatian
const ORDER_LABELS_HR: Record<PlayerOrder, string> = {
  normal: 'Normalno',
  offensive: 'Napadački',
  defensive: 'Obrambeno',
  towardsMiddle: 'Prema sredini',
  towardsWing: 'Prema krilu',
};

export function BasicLineupView({ lineupId, onPlayerSelect }: BasicLineupViewProps) {
  const { players, lineups, setLineupPlayer, updateLineup } = useAppStore();

  const lineup = lineups.find((l) => l.id === lineupId);

  const formation = useMemo(() => {
    if (!lineup) return null;
    const formationSlots = new Set<Position>();
    // Get positions from the formation
    const formationData = getFormationById(lineup.formation);
    if (formationData) {
      formationData.slots.forEach((slot: { position: Position }) => {
        formationSlots.add(slot.position);
      });
    }
    return formationSlots;
  }, [lineup]);

  const lineupPlayerIds = useMemo(() => {
    if (!lineup) return new Set<string>();
    return new Set(lineup.players.map((lp) => lp.playerId));
  }, [lineup]);

  const reserves = useMemo(() => {
    return getBestReserves(players, lineupPlayerIds, 2);
  }, [players, lineupPlayerIds]);

  const availablePlayers = useMemo(() => {
    if (!lineup) return players;
    return players.filter((p) => !lineupPlayerIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2);
  }, [players, lineup, lineupPlayerIds]);

  if (!lineup) {
    return <div className="text-muted-foreground">No lineup selected</div>;
  }

  const getPlayerAtPosition = (position: Position): Player | undefined => {
    const lineupPlayer = lineup.players.find((lp) => lp.position === position);
    if (!lineupPlayer) return undefined;
    return players.find((p) => p.id === lineupPlayer.playerId);
  };

  const getOrderAtPosition = (position: Position): PlayerOrder => {
    const lineupPlayer = lineup.players.find((lp) => lp.position === position);
    return lineupPlayer?.order || 'normal';
  };

  const handlePlayerChange = (position: Position, playerId: string) => {
    if (playerId === 'empty') {
      // Remove player from position
      const updatedPlayers = lineup.players.filter((lp) => lp.position !== position);
      updateLineup(lineupId, { players: updatedPlayers });
    } else {
      setLineupPlayer(lineupId, {
        playerId,
        position,
        order: getOrderAtPosition(position),
      });
    }
  };

  const handleOrderChange = (position: Position, order: PlayerOrder) => {
    const lineupPlayer = lineup.players.find((lp) => lp.position === position);
    if (!lineupPlayer) return;
    
    setLineupPlayer(lineupId, {
      ...lineupPlayer,
      order,
    });
  };

  const isPositionInFormation = (position: Position): boolean => {
    return formation?.has(position) || false;
  };

  return (
    <div className="space-y-4">
      {/* Main Lineup Section */}
      <Card>
        <CardHeader className="pb-2 bg-[#568f35] text-white rounded-t-lg">
          <CardTitle className="text-sm font-medium">Lineup</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {LINEUP_POSITIONS
              .filter((pos) => isPositionInFormation(pos.position))
              .map((pos) => {
                const player = getPlayerAtPosition(pos.position);
                const order = getOrderAtPosition(pos.position);
                const currentPlayerId = lineup.players.find(
                  (lp) => lp.position === pos.position
                )?.playerId;

                return (
                  <div
                    key={pos.position}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50"
                  >
                    <span className="text-xs text-muted-foreground w-28 shrink-0">
                      {pos.label}
                    </span>
                    <Select
                      value={currentPlayerId || 'empty'}
                      onValueChange={(value) => handlePlayerChange(pos.position, value)}
                    >
                      <SelectTrigger className="h-8 text-sm flex-1">
                        <SelectValue placeholder="Prazno" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="empty">Prazno</SelectItem>
                        {player && (
                          <SelectItem value={player.id}>
                            {player.firstName} {player.lastName}
                          </SelectItem>
                        )}
                        {availablePlayers.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.firstName} {p.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {pos.position !== 'keeper' && (
                      <Select
                        value={order}
                        onValueChange={(value: PlayerOrder) =>
                          handleOrderChange(pos.position, value)
                        }
                      >
                        <SelectTrigger className="h-8 text-sm w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {getValidOrdersForPosition(pos.position).map((key) => (
                            <SelectItem key={key} value={key}>
                              {ORDER_LABELS_HR[key as PlayerOrder]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {/* Reserves Section */}
      <Card>
        <CardHeader className="pb-2 bg-[#4a7a2e] text-white rounded-t-lg">
          <CardTitle className="text-sm font-medium">Rezerve</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {RESERVE_CATEGORIES.map((cat) => {
              const slot = reserves[cat.key][0];
              return (
                <div
                  key={cat.key}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50"
                >
                  <span className="text-xs text-muted-foreground w-36 shrink-0">
                    Rezerva {cat.label} (1)
                  </span>
                  <Select value={slot?.player?.id || 'empty'}>
                    <SelectTrigger className="h-8 text-sm flex-1">
                      <SelectValue placeholder="Prazno" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="empty">Prazno</SelectItem>
                      {slot?.player && (
                        <SelectItem value={slot.player.id}>
                          {slot.player.firstName} {slot.player.lastName}
                        </SelectItem>
                      )}
                      {availablePlayers.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.firstName} {p.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Tactics Section */}
      <Card>
        <CardHeader className="pb-2 bg-[#4a7a2e] text-white rounded-t-lg">
          <CardTitle className="text-sm font-medium">Taktike</CardTitle>
        </CardHeader>
        <CardContent className="p-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20">Kapiten</span>
            <Select
              value={lineup.captain || 'empty'}
              onValueChange={(value) =>
                updateLineup(lineupId, { captain: value === 'empty' ? undefined : value })
              }
            >
              <SelectTrigger className="h-8 text-sm flex-1">
                <SelectValue placeholder="Trenerov izbor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="empty">Trenerov izbor</SelectItem>
                {lineup.players.map((lp) => {
                  const p = players.find((pl) => pl.id === lp.playerId);
                  if (!p) return null;
                  return (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20">Prekidi</span>
            <Select
              value={lineup.setPiecesTaker || 'empty'}
              onValueChange={(value) =>
                updateLineup(lineupId, { setPiecesTaker: value === 'empty' ? undefined : value })
              }
            >
              <SelectTrigger className="h-8 text-sm flex-1">
                <SelectValue placeholder="Trenerov izbor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="empty">Trenerov izbor</SelectItem>
                {lineup.players.map((lp) => {
                  const p = players.find((pl) => pl.id === lp.playerId);
                  if (!p) return null;
                  return (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20">Taktike</span>
            <Select
              value={lineup.tacticType || 'normal'}
              onValueChange={(value) =>
                updateLineup(lineupId, { tacticType: value as Lineup['tacticType'] })
              }
            >
              <SelectTrigger className="h-8 text-sm flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normalno</SelectItem>
                <SelectItem value="pressing">Pressing</SelectItem>
                <SelectItem value="counterAttacks">Kontranapadi</SelectItem>
                <SelectItem value="attackOnWings">Napadi po krilu</SelectItem>
                <SelectItem value="attackInTheMiddle">Napadi po sredini</SelectItem>
                <SelectItem value="playCreatively">Kreativno</SelectItem>
                <SelectItem value="longShots">Udari iz daljine</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20">Stil igre</span>
            <Select
              value={lineup.playStyle || 'neutral'}
              onValueChange={(value) =>
                updateLineup(lineupId, { playStyle: value as Lineup['playStyle'] })
              }
            >
              <SelectTrigger className="h-8 text-sm flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="defensive">Obrambeno</SelectItem>
                <SelectItem value="neutral">Neutralno</SelectItem>
                <SelectItem value="offensive">Napadački</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
