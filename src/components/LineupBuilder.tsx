'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Player, Position, PlayerOrder, Lineup } from '@/types/hattrick';
import { FORMATIONS, getFormationById, getValidOrdersForPosition } from '@/lib/formations';
import { useAppStore, retainValidLineupReferences } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import {
  calculateTeamRatings,
  calculateEffectiveTeamRatings,
  optimizeLineupByObjective,
  calculatePlayerRating,
  getPlayerSuitabilityBreakdown,
  getPlayerSuitabilityScore,
  getBestOrderForPosition,
  getBestReserves,
  rankFormationsForPlayers,
  RatingContext,
  ReserveCategory,
  type OptimizationObjective,
} from '@/lib/ratings';
import { rankCaptainCandidates, rankSetPiecesCandidates } from '@/lib/set-pieces';
import { User, X, RotateCcw, Shield, Swords, Target, Sparkles, Shirt, Plus, LayoutGrid, List, Trophy, Sliders } from 'lucide-react';
import { BasicLineupView } from '@/components/BasicLineupView';
import { CopyBbcodeDialog } from '@/components/CopyBbcodeDialog';
import { FormationComparatorDialog } from '@/components/FormationComparatorDialog';
import { SpecialtiesSynergyBar } from '@/components/SpecialtiesSynergyBar';
import { motion, AnimatePresence } from 'framer-motion';

interface LineupBuilderProps {
  lineupId: string;
}

const ORDER_SHORT_LABEL: Record<Exclude<PlayerOrder, 'normal'>, string> = {
  offensive: 'O',
  defensive: 'D',
  towardsMiddle: 'TM',
  towardsWing: 'TW',
};

const RESERVE_CATEGORIES: ReserveCategory[] = [
  'goalkeeper',
  'defender',
  'wingback',
  'midfielder',
  'forward',
  'winger',
  'extra',
];

const RESERVE_CATEGORY_POSITION: Record<ReserveCategory, Position> = {
  goalkeeper: 'keeper',
  defender: 'centralDefender',
  wingback: 'rightBack',
  midfielder: 'innerMidfield',
  forward: 'centralForward',
  winger: 'rightWinger',
  extra: 'innerMidfield',
};

const CORE_BENCH_CATEGORIES: Exclude<ReserveCategory, 'extra'>[] = [
  'goalkeeper',
  'defender',
  'wingback',
  'midfielder',
  'forward',
  'winger',
];

export function LineupBuilder({ lineupId }: LineupBuilderProps) {
  const {
    players,
    lineups,
    teamName,
    opponentRatings,
    homeAdvantage,
    matchWeather,
    matchContext,
    setLineupPlayer,
    setLineupPlayers,
    removeLineupPlayer,
    updateLineup,
    clearLineupPlayers,
  } =
    useAppStore(
      useShallow((s) => ({
        players: s.players,
        lineups: s.lineups,
        teamName: s.teamName,
        opponentRatings: s.opponentRatings,
        homeAdvantage: s.homeAdvantage,
        matchWeather: s.matchWeather,
        matchContext: s.matchContext,
        setLineupPlayer: s.setLineupPlayer,
        setLineupPlayers: s.setLineupPlayers,
        removeLineupPlayer: s.removeLineupPlayer,
        updateLineup: s.updateLineup,
        clearLineupPlayers: s.clearLineupPlayers,
      }))
    );
  const t = useI18n();
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [draggedPlayerId, setDraggedPlayerId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'field' | 'basic'>('field');
  const [optimizeObjective, setOptimizeObjective] = useState<OptimizationObjective>('balanced');
  const [formationRecommendation, setFormationRecommendation] = useState<{
    name: string;
    averageScore: number;
    filledSlots: number;
  } | null>(null);

  const lineup = lineups.find((l) => l.id === lineupId);
  const formation = lineup ? getFormationById(lineup.formation) : null;

  const availablePlayers = useMemo(() => {
    if (!lineup) return players;
    const usedPlayerIds = new Set(lineup.players.map((p) => p.playerId));
    // Allow healthy (-1) and bruised (0) players
    return players.filter((p) => !usedPlayerIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2);
  }, [players, lineup]);

  const benchEntries = useMemo(() => {
    if (!lineup) return [];

    const ratingContext: RatingContext = {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
      weather: matchWeather,
    };
    const lineupPlayerIds = new Set(lineup.players.map((p) => p.playerId));
    const availableById = new Map(availablePlayers.map((p) => [p.id, p]));
    const reserveOverrides = lineup.reserves ?? {};

    // Exclude starting XI and valid user-picked reserve overrides from auto-assignments
    const excluded = new Set(lineupPlayerIds);
    for (const playerId of Object.values(reserveOverrides)) {
      if (playerId && availableById.has(playerId)) {
        excluded.add(playerId);
      }
    }

    const autoReserves = getBestReserves(players, excluded, 1, ratingContext);
    const assignedEntries: {
      player: Player;
      category: ReserveCategory;
      rating: number;
      isAssignedReserve: boolean;
    }[] = [];
    const assignedIds = new Set<string>();

    for (const category of RESERVE_CATEGORIES) {
      const overrideId = reserveOverrides[category];
      const overridePlayer = overrideId ? availableById.get(overrideId) : undefined;
      if (overridePlayer && !assignedIds.has(overridePlayer.id)) {
        assignedEntries.push({
          player: overridePlayer,
          category,
          rating: getPlayerSuitabilityScore(
            overridePlayer,
            RESERVE_CATEGORY_POSITION[category],
            'normal',
            ratingContext
          ),
          isAssignedReserve: true,
        });
        assignedIds.add(overridePlayer.id);
        continue;
      }

      const autoSlot = autoReserves[category]?.[0];
      if (autoSlot?.player && !assignedIds.has(autoSlot.player.id)) {
        assignedEntries.push({
          player: autoSlot.player,
          category,
          rating: autoSlot.rating ?? 0,
          isAssignedReserve: true,
        });
        assignedIds.add(autoSlot.player.id);
      }
    }

    // Remaining available players get their best natural reserve role
    const remainingEntries = availablePlayers
      .filter((p) => !assignedIds.has(p.id))
      .map((player) => {
        let bestCategory: ReserveCategory = 'midfielder';
        let bestRating = -1;
        for (const category of CORE_BENCH_CATEGORIES) {
          const score = getPlayerSuitabilityScore(
            player,
            RESERVE_CATEGORY_POSITION[category],
            'normal',
            ratingContext
          );
          if (score > bestRating) {
            bestRating = score;
            bestCategory = category;
          }
        }
        return {
          player,
          category: bestCategory,
          rating: Math.max(0, bestRating),
          isAssignedReserve: false,
        };
      })
      .sort((a, b) => b.rating - a.rating || b.player.tsi - a.player.tsi);

    return [...assignedEntries, ...remainingEntries];
  }, [availablePlayers, lineup, players, matchWeather]);

  const teamRatingsData = useMemo(() => {
    if (!lineup) return null;
    const base = calculateTeamRatings(players, lineup.players, matchWeather);
    return calculateEffectiveTeamRatings(base, lineup.tacticType, lineup.playStyle, matchContext);
  }, [players, lineup, matchWeather, matchContext]);

  const teamRatings = teamRatingsData?.ratings;
  const ratingModifiers = teamRatingsData?.modifiers;

  const rankedPlayersForSelectedPosition = useMemo(() => {
    if (!lineup || !selectedPosition) return [];

    const ratingContext: RatingContext = {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
      weather: matchWeather,
    };

    return availablePlayers
      .map((player) => ({
        player,
        recommendation: getBestOrderForPosition(player, selectedPosition, ratingContext),
      }))
      .sort(
        (a, b) =>
          b.recommendation.score - a.recommendation.score ||
          b.player.tsi - a.player.tsi ||
          a.player.lastName.localeCompare(b.player.lastName)
      );
  }, [availablePlayers, lineup, selectedPosition, matchWeather]);

  if (!lineup || !formation) {
    return (
      <div className="text-center py-12 text-muted-foreground font-normal">
        {t.selectLineupToStart}
      </div>
    );
  }

  const handlePositionClick = (position: Position) => {
    setSelectedPosition(selectedPosition === position ? null : position);
  };

  const handlePlayerSelect = (player: Player, order: PlayerOrder = 'normal') => {
    if (!selectedPosition) return;
    
    setLineupPlayer(lineupId, {
      playerId: player.id,
      position: selectedPosition,
      order,
    });
    setSelectedPosition(null);
  };

  const handleAutoOptimize = () => {
    if (!formation || !lineup) return;
    const optimized = optimizeLineupByObjective(players, formation.slots, {
      objective: optimizeObjective,
      context: {
        tacticType: lineup.tacticType,
        playStyle: lineup.playStyle,
        weather: matchWeather,
      },
      opponentRatings,
      homeAdvantage,
    });
    const onFieldIds = new Set(optimized.map((lp) => lp.playerId));
    const onFieldPlayers = players.filter((p) => onFieldIds.has(p.id));
    const bestCaptain = rankCaptainCandidates(onFieldPlayers)[0]?.player.id;
    const bestSetPieces = rankSetPiecesCandidates(onFieldPlayers)[0]?.player.id;

    setLineupPlayers(lineupId, optimized);
    if (bestCaptain || bestSetPieces) {
      updateLineup(lineupId, {
        captain: bestCaptain,
        setPiecesTaker: bestSetPieces,
      });
    }
    setFormationRecommendation(null);
  };

  const handleBestFormation = () => {
    if (!lineup) return;

    const [best] = rankFormationsForPlayers(players, FORMATIONS, {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
      weather: matchWeather,
    });
    if (!best || best.filledSlots === 0) return;

    const squadPlayerIds = new Set(players.map((p) => p.id));
    updateLineup(
      lineupId,
      retainValidLineupReferences(
        { ...lineup, formation: best.formation.id, players: best.lineup },
        squadPlayerIds
      )
    );
    setSelectedPosition(null);
    setFormationRecommendation({
      name: best.formation.name,
      averageScore: best.averageScore,
      filledSlots: best.filledSlots,
    });
  };

  const handleFormationChange = (formationId: string) => {
    const nextFormation = getFormationById(formationId);
    if (!nextFormation) return;

    const validPositions = new Set(nextFormation.slots.map((slot) => slot.position));
    const nextPlayers = lineup.players.filter((lineupPlayer) =>
      validPositions.has(lineupPlayer.position)
    );
    const squadPlayerIds = new Set(players.map((p) => p.id));

    updateLineup(
      lineupId,
      retainValidLineupReferences(
        { ...lineup, formation: formationId, players: nextPlayers },
        squadPlayerIds
      )
    );
    setSelectedPosition(null);
    setFormationRecommendation(null);
  };

  const handleDragStart = (playerId: string) => {
    setDraggedPlayerId(playerId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (position: Position) => {
    if (!draggedPlayerId) return;
    const player = players.find((candidate) => candidate.id === draggedPlayerId);
    if (!player) return;
    const context = { tacticType: lineup.tacticType, playStyle: lineup.playStyle };
    const { order } = getBestOrderForPosition(player, position, context);
    
    setLineupPlayer(lineupId, {
      playerId: draggedPlayerId,
      position,
      order,
    });
    setDraggedPlayerId(null);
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

  const handleOrderChange = (position: Position, order: PlayerOrder) => {
    const lineupPlayer = lineup.players.find((lp) => lp.position === position);
    if (!lineupPlayer) return;
    
    setLineupPlayer(lineupId, {
      ...lineupPlayer,
      order,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Formation Selector & Field */}
      <div className="lg:col-span-2 space-y-4">
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5 bg-card p-3 rounded-xl border shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={lineup.formation}
              onValueChange={handleFormationChange}
            >
              <SelectTrigger className="w-28 sm:w-32 bg-background h-9 text-xs sm:text-sm font-normal">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMATIONS.map((f) => (
                  <SelectItem key={f.id} value={f.id} className="font-normal">
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => clearLineupPlayers(lineupId)}
              className="h-9 px-2.5 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-xs sm:text-sm font-normal"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {t.clear}
            </Button>
            <Select
              value={optimizeObjective}
              onValueChange={(val) => setOptimizeObjective(val as OptimizationObjective)}
            >
              <SelectTrigger
                className="w-32 sm:w-36 bg-background h-9 text-xs sm:text-sm font-normal"
                aria-label={t.optimizeObjectiveLabel}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balanced" className="font-normal">{t.optimizeObjective.balanced}</SelectItem>
                <SelectItem value="maxWin" className="font-normal">{t.optimizeObjective.maxWin}</SelectItem>
                <SelectItem value="maxMidfield" className="font-normal">{t.optimizeObjective.maxMidfield}</SelectItem>
                <SelectItem value="maxDefense" className="font-normal">{t.optimizeObjective.maxDefense}</SelectItem>
                <SelectItem value="maxAttack" className="font-normal">{t.optimizeObjective.maxAttack}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAutoOptimize}
              className="h-9 px-2.5 bg-primary/10 text-primary hover:bg-primary/20 border-primary/20 shadow-none text-xs sm:text-sm font-normal"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {t.autoOptimize}
            </Button>
            <TooltipProvider>
              <Tooltip delayDuration={250}>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleBestFormation}
                    disabled={!players.some((player) => player.injuryLevel <= 0 && player.cards < 2)}
                    className="h-9 px-2.5 text-xs sm:text-sm font-normal"
                  >
                    <Trophy className="w-3.5 h-3.5 mr-1.5" />
                    {t.bestFormation}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-72 font-normal">
                  {t.bestFormationTooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <FormationComparatorDialog lineupId={lineupId} />
          </div>

          <div className="flex items-center justify-between gap-2 xl:justify-end">
            <CopyBbcodeDialog players={players} lineup={lineup} teamName={teamName} />
            <div className="flex items-center border rounded-md" role="group" aria-label="View mode">
              <Button
                variant={viewMode === 'field' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-r-none font-normal"
                onClick={() => setViewMode('field')}
                aria-label="Field view"
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant={viewMode === 'basic' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-l-none font-normal"
                onClick={() => setViewMode('basic')}
                aria-label="Table list view"
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
            <Badge variant="outline" className="bg-background font-normal font-mono text-xs">
              {lineup.players.length}/11 {t.players}
            </Badge>
          </div>
        </div>

        {/* Quick Tactical & Roles Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-card border border-border/60 shadow-xs text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-normal text-[11px] uppercase tracking-wider">{t.tactic}:</span>
              <Select
                value={lineup.tacticType || 'normal'}
                onValueChange={(value) => updateLineup(lineupId, { tacticType: value as Lineup['tacticType'] })}
              >
                <SelectTrigger className="h-8 text-xs bg-background w-36 font-normal">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal" className="font-normal">{t.tacticName.normal}</SelectItem>
                  <SelectItem value="pressing" className="font-normal">{t.tacticName.pressing}</SelectItem>
                  <SelectItem value="counterAttacks" className="font-normal">{t.tacticName.counterAttacks}</SelectItem>
                  <SelectItem value="attackOnWings" className="font-normal">{t.tacticName.attackOnWings}</SelectItem>
                  <SelectItem value="attackInTheMiddle" className="font-normal">{t.tacticName.attackInTheMiddle}</SelectItem>
                  <SelectItem value="playCreatively" className="font-normal">{t.tacticName.playCreatively}</SelectItem>
                  <SelectItem value="longShots" className="font-normal">{t.tacticName.longShots}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-normal text-[11px] uppercase tracking-wider">{t.playStyleLabel}:</span>
              <Select
                value={lineup.playStyle || 'neutral'}
                onValueChange={(value) => updateLineup(lineupId, { playStyle: value as Lineup['playStyle'] })}
              >
                <SelectTrigger className="h-8 text-xs bg-background w-30 font-normal">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="defensive" className="font-normal">{t.playStyleName.defensive}</SelectItem>
                  <SelectItem value="neutral" className="font-normal">{t.playStyleName.neutral}</SelectItem>
                  <SelectItem value="offensive" className="font-normal">{t.playStyleName.offensive}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-normal text-[11px] uppercase tracking-wider">{t.captainShort}:</span>
              <Select
                value={lineup.captain || 'empty'}
                onValueChange={(value) => updateLineup(lineupId, { captain: value === 'empty' ? undefined : value })}
              >
                <SelectTrigger className="h-8 text-xs bg-background w-34 font-normal">
                  <SelectValue placeholder={t.coachChoice} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="empty" className="font-normal">{t.coachChoice}</SelectItem>
                  {lineup.players.map((lp) => {
                    const p = players.find((pl) => pl.id === lp.playerId);
                    if (!p) return null;
                    return (
                      <SelectItem key={p.id} value={p.id} className="font-normal">
                        {p.firstName} {p.lastName}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-normal text-[11px] uppercase tracking-wider">{t.setPiecesShort}:</span>
              <Select
                value={lineup.setPiecesTaker || 'empty'}
                onValueChange={(value) => updateLineup(lineupId, { setPiecesTaker: value === 'empty' ? undefined : value })}
              >
                <SelectTrigger className="h-8 text-xs bg-background w-34 font-normal">
                  <SelectValue placeholder={t.coachChoice} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="empty" className="font-normal">{t.coachChoice}</SelectItem>
                  {lineup.players.map((lp) => {
                    const p = players.find((pl) => pl.id === lp.playerId);
                    if (!p) return null;
                    return (
                      <SelectItem key={p.id} value={p.id} className="font-normal">
                        {p.firstName} {p.lastName}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Specialties synergy bar */}
        <SpecialtiesSynergyBar players={players} lineup={lineup} />

        {formationRecommendation && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-normal"
          >
            <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              {t.bestFit}: <span className="font-normal text-primary">{formationRecommendation.name}</span>
            </span>
            <span className="text-muted-foreground">
              {formationRecommendation.filledSlots}/11 {t.positionsFilled} - {t.averageFit}{' '}
              {formationRecommendation.averageScore.toFixed(1)}
            </span>
          </div>
        )}

        {viewMode === 'basic' ? (
          <BasicLineupView lineupId={lineupId} />
        ) : (
          <>
        {/* Football Field */}
        <div className="relative aspect-3/4 rounded-3xl overflow-hidden border-4 border-white/20 shadow-2xl pitch-container">
          {/* Field Pattern/Grass Texture */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.06)_1px,transparent_1px)] bg-size-[3rem_3rem] opacity-40 pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(0,0,0,0.35)_100%)] pointer-events-none" />
          
          {/* Grass Alternating Stripes */}
          <div className="absolute inset-0 flex flex-col pointer-events-none">
             {Array.from({ length: 10 }).map((_, i) => (
               <div key={i} className={`flex-1 ${i % 2 === 0 ? 'bg-white/5' : 'bg-black/5'}`} />
             ))}
          </div>

          {/* Field Markings */}
          <div className="absolute inset-0 opacity-85 pointer-events-none">
            {/* Center circle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 border-2 border-white/80 rounded-full shadow-[0_0_15px_rgba(255,255,255,0.2)]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white/90 rounded-full" />
            {/* Center line */}
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white/80" />
            {/* Penalty areas */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-36 border-2 border-t-0 border-white/80 bg-white/5" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 h-36 border-2 border-b-0 border-white/80 bg-white/5" />
            {/* Goal areas */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-14 border-2 border-t-0 border-white/80" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-36 h-14 border-2 border-b-0 border-white/80" />
            {/* Corner arcs */}
            <div className="absolute top-0 left-0 w-8 h-8 border-b-2 border-r-2 border-white/80 rounded-br-full" />
            <div className="absolute top-0 right-0 w-8 h-8 border-b-2 border-l-2 border-white/80 rounded-bl-full" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-t-2 border-r-2 border-white/80 rounded-tr-full" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-t-2 border-l-2 border-white/80 rounded-tl-full" />
          </div>

          {/* Player positions */}
          {formation.slots.map((slot) => {
            const player = getPlayerAtPosition(slot.position);
            const order = getOrderAtPosition(slot.position);
            const isSelected = selectedPosition === slot.position;
            const isCaptain = player && lineup.captain === player.id;
            const isSetPieces = player && lineup.setPiecesTaker === player.id;
            const isInjured = player && player.injuryLevel > 0;
            const isBruised = player && player.injuryLevel === 0;
            const isSuspended = player && player.cards >= 2;

            return (
              <div
                key={slot.position}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${slot.x}%`, top: `${slot.y}%`, zIndex: isSelected ? 30 : 10 }}
              >
              <TooltipProvider>
                <Tooltip delayDuration={200}>
                  <TooltipTrigger asChild>
                    <motion.div
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`${t.position[slot.position]}: ${player ? `${player.firstName} ${player.lastName}` : t.selectForPosition}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePositionClick(slot.position);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 focus-visible:outline-offset-4 rounded-2xl"
                      onClick={() => handlePositionClick(slot.position)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(slot.position)}
                      animate={{ 
                        scale: isSelected ? 1.18 : 1,
                      }}
                      whileHover={{ scale: 1.12 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    >
                      <div
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl flex flex-col items-center justify-center transition-all shadow-2xl ${
                          player
                            ? isInjured || isSuspended
                              ? 'bg-rose-950/90 text-white border-2 border-rose-400/80 shadow-rose-950/50'
                              : 'bg-slate-950/90 text-white border-2 border-emerald-400/80 shadow-emerald-950/50'
                            : isSelected
                            ? 'bg-amber-400 text-slate-950 border-2 border-amber-200 ring-4 ring-amber-400/40'
                            : 'bg-slate-900/50 text-white/90 border-2 border-white/30 backdrop-blur-md hover:bg-slate-900/70'
                        }`}
                      >
                        {player ? (
                          <>
                            {/* Role indicators (Captain / Set Pieces) */}
                            {isCaptain && (
                              <div
                                className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-normal text-[10px] flex items-center justify-center border-2 border-white shadow-md z-30"
                                title={t.captain}
                              >
                                C
                              </div>
                            )}
                            {isSetPieces && (
                              <div
                                className="absolute -top-2 -right-2 px-1 h-5 rounded-full bg-sky-400 text-slate-950 font-normal text-[8px] flex items-center justify-center border-2 border-white shadow-md z-30"
                                title={t.setPiecesTaker}
                              >
                                SP
                              </div>
                            )}

                            {/* Top Rating Badge */}
                            <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full border border-white/80 flex items-center justify-center shadow-lg ${
                              isInjured || isSuspended
                                ? 'bg-rose-600 text-white'
                                : 'bg-gradient-to-r from-emerald-500 to-green-600 text-white'
                            }`}>
                              <span className="text-[11px] font-normal tracking-tight">
                                {isInjured
                                  ? `+${player.injuryLevel}`
                                  : isSuspended
                                  ? 'Red'
                                  : calculatePlayerRating(player, slot.position, order, {
                                      tacticType: lineup.tacticType,
                                      playStyle: lineup.playStyle,
                                      weather: matchWeather,
                                    }).toFixed(1)}
                              </span>
                            </div>
                            
                            <Shirt className={`w-7 h-7 mb-0.5 mt-1 ${isInjured || isSuspended ? 'text-rose-400' : 'text-emerald-400'}`} strokeWidth={1.5} aria-hidden="true" />
                            
                            <span className="text-[10px] font-normal truncate max-w-15 px-1.5 py-0.5 bg-black/60 rounded-md leading-tight text-center text-emerald-100 border border-emerald-500/20">
                              {player.lastName.substring(0, 9)}
                            </span>
                            
                            {order !== 'normal' && (
                              <div
                                className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[9px] font-medium px-1.5 py-0.5 min-w-5 text-center leading-none rounded-full border border-white shadow-md z-20"
                                title={t.order[order]}
                              >
                                {ORDER_SHORT_LABEL[order]}
                              </div>
                            )}

                            {isBruised && !isInjured && (
                              <div className="absolute -bottom-2.5 -left-2.5 bg-amber-500 text-slate-950 text-[8px] font-normal px-1 py-0.5 rounded-full border border-white z-20" title={t.bruisedTitle}>
                                +0
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col items-center">
                            <span className="text-xs font-normal tracking-wide opacity-90">{slot.label}</span>
                          </div>
                        )}
                        
                        {/* Position Indicator Ring */}
                        {isSelected && (
                          <motion.div 
                            layoutId="selection-ring"
                            className="absolute -inset-1 rounded-2xl ring-4 ring-amber-400/60 ring-offset-2 ring-offset-black/40"
                            transition={{ duration: 0.2 }}
                          />
                        )}
                      </div>
                    </motion.div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-slate-900/95 text-slate-100 border border-slate-700/80 backdrop-blur-md shadow-2xl p-3 font-normal">
                    <div className="text-sm font-normal">
                      <p className="font-normal text-emerald-400">{t.position[slot.position]}</p>
                      {player && (
                        <div className="flex flex-col gap-1 mt-1.5">
                          <p className="text-white font-normal text-base">
                            {player.firstName} {player.lastName}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-300">
                            {player.specialty !== 'none' && (
                              <Badge variant="secondary" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] h-4 px-1.5 font-normal">
                                {t.specialty[player.specialty]}
                              </Badge>
                            )}
                            <span>TSI: <strong className="font-normal">{player.tsi.toLocaleString()}</strong></span>
                          </div>
                          {(isInjured || isSuspended) && (
                            <p className="text-xs text-rose-400 font-normal">
                              {isInjured ? `${t.injured}: +${player.injuryLevel} wks` : t.suspended} ({t.action}: 0.0)
                            </p>
                          )}
                          {(() => {
                            const breakdown = getPlayerSuitabilityBreakdown(player, slot.position, order, {
                              tacticType: lineup.tacticType,
                              playStyle: lineup.playStyle,
                              weather: matchWeather,
                            });
                            return (
                              <p className="text-xs text-slate-400 mt-0.5 font-normal">
                                {t.baseRating}: {breakdown.baseRating.toFixed(1)} | {t.tacticBonus}: +{breakdown.tacticBonus.toFixed(1)} | {t.playStyleBonus}: +{breakdown.playStyleBonus.toFixed(1)}
                              </p>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              {player && (
                <motion.button
                  type="button"
                  aria-label={`${t.remove} ${player.firstName} ${player.lastName}`}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.25 }}
                  className="absolute -bottom-2.5 -right-2.5 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white shadow-xl border-2 border-white z-30 cursor-pointer hover:bg-red-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLineupPlayer(lineupId, slot.position);
                  }}
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </motion.button>
              )}
              </div>
            );
          })}
        </div>

        {/* Position Orders / Individual Instructions Card */}
        {lineup.players.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="border-border/60 overflow-hidden shadow-xs">
              <CardHeader className="pb-2.5 pt-3.5 bg-muted/20">
                <CardTitle className="text-xs sm:text-sm flex items-center justify-between uppercase tracking-wider text-muted-foreground font-normal">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-primary" />
                    {t.instructions}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs font-normal">
                    {lineup.players.filter((lp) => lp.position !== 'keeper').length} {t.players}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-4">
                <ScrollArea className="max-h-56 pr-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {lineup.players
                      .filter((lp) => lp.position !== 'keeper')
                      .map((lp) => {
                        const player = players.find((p) => p.id === lp.playerId);
                        if (!player) return null;
                        
                        return (
                          <div
                            key={lp.position}
                            className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/40 border border-border/50 text-xs sm:text-sm font-normal"
                          >
                            <div className="truncate min-w-0 pr-1">
                              <span className="block text-[10px] font-normal uppercase text-primary truncate">
                                {t.position[lp.position]}
                              </span>
                              <span className="font-normal text-foreground truncate block">
                                {player.firstName} {player.lastName}
                              </span>
                            </div>
                            <Select
                              value={lp.order}
                              onValueChange={(value: PlayerOrder) =>
                                handleOrderChange(lp.position, value)
                              }
                            >
                              <SelectTrigger className="w-26 h-7.5 text-xs shrink-0 bg-background font-normal">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {getValidOrdersForPosition(lp.position).map((key) => (
                                  <SelectItem key={key} value={key} className="text-xs font-normal">
                                    {t.order[key as PlayerOrder]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Team Ratings */}
        {teamRatings && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-border/60 overflow-hidden shadow-xs">
              <CardHeader className="pb-2.5 pt-3.5 bg-muted/20">
                <CardTitle className="text-xs sm:text-sm flex items-center justify-between uppercase tracking-wider text-muted-foreground font-normal">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-primary" />
                    {t.expectedLineupRatings}
                  </span>
                  <div className="flex items-center gap-2">
                    {ratingModifiers && ratingModifiers.notes.length > 0 && (
                      <span className="text-[10px] text-muted-foreground font-normal hidden sm:inline">
                        {ratingModifiers.notes.join(' · ')}
                      </span>
                    )}
                    <Badge variant="outline" className="font-mono text-xs text-primary border-primary/20 font-normal">
                      {t.overall}: {((teamRatings.rightDefense + teamRatings.centralDefense + teamRatings.leftDefense + teamRatings.midfield * 3 + teamRatings.rightAttack + teamRatings.centralAttack + teamRatings.leftAttack) / 7).toFixed(1)}
                    </Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Defense Sector */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-blue-500/5 border border-blue-500/15 space-y-1.5">
                    <div className="flex items-center gap-1 text-xs font-normal text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                      <Shield className="w-3.5 h-3.5" />
                      <span>{t.defense}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-center">
                      <RatingDisplay label={t.left} value={teamRatings.leftDefense} color="blue" />
                      <RatingDisplay label={t.center} value={teamRatings.centralDefense} color="blue" />
                      <RatingDisplay label={t.right} value={teamRatings.rightDefense} color="blue" />
                    </div>
                  </div>

                  {/* Midfield Sector */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5 flex flex-col justify-between">
                    <div className="flex items-center gap-1 text-xs font-normal text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{t.midfield}</span>
                    </div>
                    <div className="text-center py-1">
                      <p className="text-2xl font-normal text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {teamRatings.midfield.toFixed(1)}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-normal uppercase tracking-wider">
                        {t.possessionAndControl}
                      </p>
                    </div>
                  </div>

                  {/* Attack Sector */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/15 space-y-1.5">
                    <div className="flex items-center gap-1 text-xs font-normal text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                      <Swords className="w-3.5 h-3.5" />
                      <span>{t.attack}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-center">
                      <RatingDisplay label={t.left} value={teamRatings.leftAttack} color="red" />
                      <RatingDisplay label={t.center} value={teamRatings.centralAttack} color="red" />
                      <RatingDisplay label={t.right} value={teamRatings.rightAttack} color="red" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
          </>
        )}
      </div>

      {/* Player Selection Panel */}
      <div className="space-y-4 h-full flex flex-col">
        <AnimatePresence mode="wait">
          {selectedPosition ? (
            <motion.div
              key="selection"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="flex-1 flex flex-col"
            >
              <Card className="border-primary h-full flex flex-col shadow-md overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/30">
                  <CardTitle className="text-sm flex items-center justify-between font-normal">
                    <span>{t.selectForPosition} <span className="text-primary">{t.position[selectedPosition]}</span></span>
                    <Button variant="ghost" size="icon" className="h-6 w-6 font-normal" onClick={() => setSelectedPosition(null)} aria-label={t.close}>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <ScrollArea className="h-150 lg:h-[calc(100vh-300px)]">
                    <div className="p-4 space-y-2">
                      {rankedPlayersForSelectedPosition.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8 font-normal">
                          {t.noPlayersForPosition}
                        </p>
                      ) : (
                        rankedPlayersForSelectedPosition.map(({ player, recommendation }, index) => (
                          <PlayerSelectItem
                            key={player.id}
                            player={player}
                            recommendation={recommendation}
                            rank={index + 1}
                            onSelect={handlePlayerSelect}
                          />
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="roster"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="flex-1 flex flex-col"
            >
              <Card className="h-full flex flex-col overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/30">
                  <CardTitle className="text-sm font-normal">{t.benchReserves}</CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <ScrollArea className="h-150 lg:h-[calc(100vh-300px)]">
                    <div className="p-4 space-y-2">
                      {benchEntries.map(({ player, category, rating, isAssignedReserve }) => {
                        const categoryLabel = t[category === 'winger' ? 'wingerPos' : category];
                        return (
                          <motion.div
                            layout
                            key={player.id}
                            className="flex items-center gap-3 p-3 rounded-lg bg-card border hover:border-primary/50 hover:shadow-md cursor-grab active:cursor-grabbing transition-all group font-normal"
                            draggable
                            onDragStart={() => handleDragStart(player.id)}
                            whileHover={{ scale: 1.025 }}
                          >
                            <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors font-normal shrink-0">
                              <User className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0 font-normal space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-normal truncate">
                                  {player.firstName} {player.lastName}
                                </p>
                                <span className="text-xs font-mono text-primary shrink-0">
                                  {rating.toFixed(1)}
                                </span>
                              </div>
                              <div>
                                <Badge
                                  variant={isAssignedReserve ? 'default' : 'secondary'}
                                  className={`text-[10px] px-1.5 py-0 font-normal ${
                                    isAssignedReserve
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {isAssignedReserve ? `${t.reserveLabel}: ${categoryLabel}` : categoryLabel}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground font-normal">
                                <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {player.form}</span>
                                <span className="w-px h-3 bg-border" />
                                <span>TSI: {player.tsi.toLocaleString()}</span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                  <div className="p-3 bg-muted/20 border-t text-center">
                    <p className="text-xs text-muted-foreground font-normal">
                      {t.dragPlayersHint}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PlayerSelectItem({
  player,
  recommendation,
  rank,
  onSelect,
}: {
  player: Player;
  recommendation: ReturnType<typeof getBestOrderForPosition>;
  rank: number;
  onSelect: (player: Player, order: PlayerOrder) => void;
}) {
  const t = useI18n();
  const { order, score } = recommendation;

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`${player.firstName} ${player.lastName}, ${score.toFixed(1)}, ${t.order[order]}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(player, order);
        }
      }}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-accent hover:border-primary/30 transition-all cursor-pointer group font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      onClick={() => onSelect(player, order)}
    >
      <div className="relative w-10 h-10 shrink-0 rounded-full bg-muted flex items-center justify-center border group-hover:border-primary group-hover:bg-primary/10 transition-colors">
        <User className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
        <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-normal flex items-center justify-center border-2 border-card">
          {rank}
        </span>
      </div>
      <div className="flex-1 min-w-0 font-normal">
        <p className="text-sm font-normal truncate">
          {player.firstName} {player.lastName}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground font-normal">
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
            {t.sortForm}: {player.form}
          </Badge>
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
            {score.toFixed(1)} · {t.order[order]}
          </Badge>
          {player.specialty !== 'none' && (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px] font-normal">
              {t.specialty[player.specialty]}
            </Badge>
          )}
          {player.injuryLevel === 0 && (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px] font-normal text-orange-600 border-orange-200 bg-orange-50">
              <Plus className="w-2.5 h-2.5 mr-0.5" /> 0
            </Badge>
          )}
        </div>
      </div>
      <Button size="sm" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity h-8 font-normal">
        {t.action}
      </Button>
    </motion.div>
  );
}

function RatingDisplay({
  label,
  value,
  color = 'neutral',
}: {
  label: string;
  value: number;
  color?: 'blue' | 'red' | 'emerald' | 'neutral';
}) {
  const displayValue = Math.round(value * 10) / 10;
  const textColor = {
    blue: 'text-blue-600 dark:text-blue-400',
    red: 'text-rose-600 dark:text-rose-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    neutral: 'text-foreground',
  }[color];
  
  return (
    <div className="flex flex-col items-center justify-center p-1.5 rounded-lg bg-background/60 border border-border/40 min-w-0">
      <span className="text-[9px] uppercase font-normal text-muted-foreground tracking-wider truncate w-full">{label}</span>
      <p className={`text-sm sm:text-base font-normal tabular-nums ${textColor}`}>
        {displayValue.toFixed(1)}
      </p>
    </div>
  );
}
