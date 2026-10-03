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
import { Player, Position, PlayerOrder, Lineup } from '@/types/hattrick';
import { getFormationById, getValidOrdersForPosition } from '@/lib/formations';
import { 
  getBestReserves, 
  ReserveCategory,
} from '@/lib/ratings';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';

interface BasicLineupViewProps {
  lineupId: string;
}

// Position order matching Hattrick's layout
const LINEUP_POSITIONS: Position[] = [
  'keeper',
  'leftBack',
  'leftCentralDefender',
  'centralDefender',
  'rightCentralDefender',
  'rightBack',
  'leftWinger',
  'leftInnerMidfield',
  'innerMidfield',
  'rightInnerMidfield',
  'rightWinger',
  'leftForward',
  'centralForward',
  'rightForward',
];

// Reserve categories
const RESERVE_CATEGORIES: ReserveCategory[] = [
  'goalkeeper',
  'defender',
  'wingback',
  'midfielder',
  'forward',
  'winger',
  'extra',
];

export function BasicLineupView({ lineupId }: BasicLineupViewProps) {
  const { players, lineups, setLineupPlayer, updateLineup } =
    useAppStore(
      useShallow((s) => ({
        players: s.players,
        lineups: s.lineups,
        setLineupPlayer: s.setLineupPlayer,
        updateLineup: s.updateLineup,
      }))
    );
  const t = useI18n();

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

  const ratingContext = useMemo(
    () => ({ tacticType: lineup?.tacticType, playStyle: lineup?.playStyle }),
    [lineup?.tacticType, lineup?.playStyle]
  );

  const playersById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  // User-picked reserve is valid only if the player still exists and is available
  const isValidReserve = (playerId: string | undefined): boolean => {
    if (!playerId || lineupPlayerIds.has(playerId)) return false;
    const player = playersById.get(playerId);
    return !!player && player.injuryLevel <= 0 && player.cards < 2;
  };

  const reserveOverrides = lineup?.reserves ?? {};

  const reserves = useMemo(() => {
    // Exclude starting XI and valid user-picked reserves from auto suggestions
    const excluded = new Set(lineupPlayerIds);
    for (const playerId of Object.values(reserveOverrides)) {
      if (isValidReserve(playerId)) excluded.add(playerId);
    }
    return getBestReserves(players, excluded, 2, ratingContext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, lineupPlayerIds, ratingContext, lineup?.reserves]);

  const availablePlayers = useMemo(() => {
    if (!lineup) return players;
    return players.filter((p) => !lineupPlayerIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2);
  }, [players, lineup, lineupPlayerIds]);

  if (!lineup) {
    return <div className="text-muted-foreground">{t.noLineupSelected}</div>;
  }

  const handleReserveChange = (category: ReserveCategory, playerId: string) => {
    const nextReserves = { ...lineup.reserves };
    if (playerId === 'empty') {
      delete nextReserves[category];
    } else {
      nextReserves[category] = playerId;
    }
    updateLineup(lineupId, { reserves: nextReserves });
  };

  const getReserveForCategory = (cat: ReserveCategory): Player | undefined => {
    const overrideId = reserveOverrides[cat];
    if (isValidReserve(overrideId)) return playersById.get(overrideId);
    return reserves[cat][0]?.player;
  };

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
      <Card className="overflow-hidden border-border/60 shadow-xs">
        <CardHeader className="py-2.5 px-4 bg-emerald-700 dark:bg-emerald-800 text-white rounded-t-lg">
          <CardTitle className="text-xs sm:text-sm font-normal uppercase tracking-wider flex items-center justify-between">
            <span>{t.startingLineup}</span>
            <span className="font-mono text-xs opacity-90">{lineup.players.length} / 11 {t.selectedCount}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {LINEUP_POSITIONS
              .filter((pos) => isPositionInFormation(pos))
              .map((pos) => {
                const player = getPlayerAtPosition(pos);
                const order = getOrderAtPosition(pos);
                const currentPlayerId = lineup.players.find(
                  (lp) => lp.position === pos
                )?.playerId;

                return (
                  <div
                    key={pos}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:px-4 sm:py-3 hover:bg-muted/40 transition-colors"
                  >
                    <span className="text-xs font-normal text-foreground/80 sm:w-32 shrink-0 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      {t.position[pos]}
                    </span>
                    <div className="flex items-center gap-2 flex-1 w-full min-w-0">
                      <Select
                        value={currentPlayerId || 'empty'}
                        onValueChange={(value) => handlePlayerChange(pos, value)}
                      >
                        <SelectTrigger aria-label={`${t.position[pos]}: ${player ? `${player.firstName} ${player.lastName}` : t.emptySlot}`} className="h-9 text-xs sm:text-sm flex-1 min-w-0 bg-background">
                          <SelectValue placeholder={t.empty} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="empty" className="text-muted-foreground italic">{t.emptySlot}</SelectItem>
                          {player && (
                            <SelectItem value={player.id} className="font-normal">
                              {player.firstName} {player.lastName} ({player.tsi.toLocaleString()} TSI)
                            </SelectItem>
                          )}
                          {availablePlayers.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.firstName} {p.lastName} ({p.tsi.toLocaleString()} TSI)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {pos !== 'keeper' && (
                        <Select
                          value={order}
                          onValueChange={(value: PlayerOrder) =>
                            handleOrderChange(pos, value)
                          }
                        >
                          <SelectTrigger aria-label={`${t.position[pos]} ${t.instructions}`} className="h-9 text-xs sm:text-sm w-32 sm:w-36 shrink-0 bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {getValidOrdersForPosition(pos).map((key) => (
                              <SelectItem key={key} value={key} className="text-xs">
                                {t.order[key as PlayerOrder]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {/* Reserves Section */}
      <Card className="overflow-hidden border-border/60 shadow-xs">
        <CardHeader className="py-2.5 px-4 bg-emerald-800/90 dark:bg-emerald-900 text-white rounded-t-lg">
          <CardTitle className="text-xs sm:text-sm font-normal uppercase tracking-wider">{t.reservesAndSubs}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/50">
            {RESERVE_CATEGORIES.map((cat) => {
              const reservePlayer = getReserveForCategory(cat);
              const isOverride = isValidReserve(reserveOverrides[cat]);
              return (
                <div
                  key={cat}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:px-4 sm:py-2.5 hover:bg-muted/40 transition-colors"
                >
                  <span className="text-xs font-normal text-muted-foreground sm:w-40 shrink-0">
                    {t.reserveLabel} {t[cat === 'winger' ? 'wingerPos' : cat]}
                  </span>
                  <Select
                    value={reservePlayer?.id || 'empty'}
                    onValueChange={(value) => handleReserveChange(cat, value)}
                  >
                    <SelectTrigger aria-label={`${t.reserveLabel} ${t[cat === 'winger' ? 'wingerPos' : cat]}`} className="h-9 text-xs sm:text-sm flex-1 bg-background">
                      <SelectValue placeholder={t.empty} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="empty" className="text-muted-foreground italic">{t.empty}</SelectItem>
                      {reservePlayer && (
                        <SelectItem value={reservePlayer.id} className="font-normal">
                          {reservePlayer.firstName} {reservePlayer.lastName}
                          {!isOverride ? ` (${t.autoOptimize})` : ''}
                        </SelectItem>
                      )}
                      {availablePlayers
                        .filter((p) => p.id !== reservePlayer?.id)
                        .map((p) => (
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
      <Card className="overflow-hidden border-border/60 shadow-xs">
        <CardHeader className="py-2.5 px-4 bg-emerald-800/90 dark:bg-emerald-900 text-white rounded-t-lg">
          <CardTitle className="text-xs sm:text-sm font-normal uppercase tracking-wider">{t.tacticsAndRoles}</CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-normal text-muted-foreground w-24 shrink-0">{t.captain}</span>
              <Select
                value={lineup.captain || 'empty'}
                onValueChange={(value) =>
                  updateLineup(lineupId, { captain: value === 'empty' ? undefined : value })
                }
              >
                <SelectTrigger aria-label={t.captain} className="h-9 text-xs sm:text-sm flex-1 bg-background">
                  <SelectValue placeholder={t.coachChoice} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="empty">{t.coachChoice}</SelectItem>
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

            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-normal text-muted-foreground w-24 shrink-0">{t.setPiecesTaker}</span>
              <Select
                value={lineup.setPiecesTaker || 'empty'}
                onValueChange={(value) =>
                  updateLineup(lineupId, { setPiecesTaker: value === 'empty' ? undefined : value })
                }
              >
                <SelectTrigger aria-label={t.setPiecesTaker} className="h-9 text-xs sm:text-sm flex-1 bg-background">
                  <SelectValue placeholder={t.coachChoice} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="empty">{t.coachChoice}</SelectItem>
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

            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-normal text-muted-foreground w-24 shrink-0">{t.tactic}</span>
              <Select
                value={lineup.tacticType || 'normal'}
                onValueChange={(value) =>
                  updateLineup(lineupId, { tacticType: value as Lineup['tacticType'] })
                }
              >
                <SelectTrigger aria-label={t.tactic} className="h-9 text-xs sm:text-sm flex-1 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">{t.tacticName.normal}</SelectItem>
                  <SelectItem value="pressing">{t.tacticName.pressing}</SelectItem>
                  <SelectItem value="counterAttacks">{t.tacticName.counterAttacks}</SelectItem>
                  <SelectItem value="attackOnWings">{t.tacticName.attackOnWings}</SelectItem>
                  <SelectItem value="attackInTheMiddle">{t.tacticName.attackInTheMiddle}</SelectItem>
                  <SelectItem value="playCreatively">{t.tacticName.playCreatively}</SelectItem>
                  <SelectItem value="longShots">{t.tacticName.longShots}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-normal text-muted-foreground w-24 shrink-0">{t.playStyleLabel}</span>
              <Select
                value={lineup.playStyle || 'neutral'}
                onValueChange={(value) =>
                  updateLineup(lineupId, { playStyle: value as Lineup['playStyle'] })
                }
              >
                <SelectTrigger aria-label={t.playStyleLabel} className="h-9 text-xs sm:text-sm flex-1 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="defensive">{t.playStyleName.defensive}</SelectItem>
                  <SelectItem value="neutral">{t.playStyleName.neutral}</SelectItem>
                  <SelectItem value="offensive">{t.playStyleName.offensive}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
