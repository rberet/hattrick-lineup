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
import { Player, Position, PlayerOrder } from '@/types/hattrick';
import { FORMATIONS, getFormationById, getValidOrdersForPosition } from '@/lib/formations';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import {
  calculateTeamRatings,
  optimizeLineup,
  calculatePlayerRating,
  getPlayerSuitabilityBreakdown,
  getBestOrderForPosition,
  rankFormationsForPlayers,
  RatingContext,
} from '@/lib/ratings';
import { User, X, RotateCcw, Shield, Swords, Target, Sparkles, Shirt, Plus, ClipboardCopy, Check, LayoutGrid, List, Trophy, Sliders } from 'lucide-react';
import { BasicLineupView } from '@/components/BasicLineupView';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { generateLineupBBCode, copyToClipboard, CopyLineupOptions } from '@/lib/bbcode';
import { MatchInfo } from '@/types/hattrick';
import { motion, AnimatePresence } from 'framer-motion';

interface LineupBuilderProps {
  lineupId: string;
}

export function LineupBuilder({ lineupId }: LineupBuilderProps) {
  const { players, lineups, teamName, setLineupPlayer, setLineupPlayers, removeLineupPlayer, updateLineup, clearLineupPlayers } = useAppStore();
  const t = useI18n();
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [draggedPlayerId, setDraggedPlayerId] = useState<string | null>(null);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [matchInfo, setMatchInfo] = useState<MatchInfo>({
    homeTeam: '',
    awayTeam: teamName || 'My Team',
    matchDate: new Date().toLocaleDateString('en-GB'),
    matchTime: '20:00',
    matchId: '',
  });
  const [copyOptions, setCopyOptions] = useState<CopyLineupOptions>({
    includeMatchHeader: true,
    includeReserves: true,
    includeCaptainAndSetPieces: true,
  });
  const [viewMode, setViewMode] = useState<'field' | 'basic'>('field');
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

  const teamRatings = useMemo(() => {
    if (!lineup) return null;
    return calculateTeamRatings(players, lineup.players);
  }, [players, lineup]);

  const rankedPlayersForSelectedPosition = useMemo(() => {
    if (!lineup || !selectedPosition) return [];

    const ratingContext: RatingContext = {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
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
  }, [availablePlayers, lineup, selectedPosition]);

  if (!lineup || !formation) {
    return (
      <div className="text-center py-12 text-muted-foreground">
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
    const optimized = optimizeLineup(players, formation.slots, {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
    });
    setLineupPlayers(lineupId, optimized);
    setFormationRecommendation(null);
  };

  const handleBestFormation = () => {
    if (!lineup) return;

    const [best] = rankFormationsForPlayers(players, FORMATIONS, {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
    });
    if (!best || best.filledSlots === 0) return;

    const selectedPlayerIds = new Set(best.lineup.map((lineupPlayer) => lineupPlayer.playerId));
    updateLineup(lineupId, {
      formation: best.formation.id,
      players: best.lineup,
      captain:
        lineup.captain && selectedPlayerIds.has(lineup.captain) ? lineup.captain : undefined,
      setPiecesTaker:
        lineup.setPiecesTaker && selectedPlayerIds.has(lineup.setPiecesTaker)
          ? lineup.setPiecesTaker
          : undefined,
      penalties:
        lineup.penalties && selectedPlayerIds.has(lineup.penalties)
          ? lineup.penalties
          : undefined,
    });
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
    const nextPlayerIds = new Set(nextPlayers.map((lineupPlayer) => lineupPlayer.playerId));

    updateLineup(lineupId, {
      formation: formationId,
      players: nextPlayers,
      captain: lineup.captain && nextPlayerIds.has(lineup.captain) ? lineup.captain : undefined,
      setPiecesTaker:
        lineup.setPiecesTaker && nextPlayerIds.has(lineup.setPiecesTaker)
          ? lineup.setPiecesTaker
          : undefined,
      penalties:
        lineup.penalties && nextPlayerIds.has(lineup.penalties)
          ? lineup.penalties
          : undefined,
    });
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

  const handleCopyLineup = async () => {
    if (!lineup) return;
    
    const options: CopyLineupOptions = {
      ...copyOptions,
      matchInfo: copyOptions.includeMatchHeader ? matchInfo : undefined,
    };
    
    const bbcode = generateLineupBBCode(players, lineup, options);
    await copyToClipboard(bbcode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-2.5 bg-card p-3 rounded-xl border shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={lineup.formation}
              onValueChange={handleFormationChange}
            >
              <SelectTrigger className="w-28 sm:w-32 bg-background h-9 text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMATIONS.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => clearLineupPlayers(lineupId)}
              className="h-9 px-2.5 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-xs sm:text-sm"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {t.clear}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAutoOptimize}
              className="h-9 px-2.5 bg-primary/10 text-primary hover:bg-primary/20 border-primary/20 shadow-none text-xs sm:text-sm"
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
                    className="h-9 px-2.5 text-xs sm:text-sm"
                  >
                    <Trophy className="w-3.5 h-3.5 mr-1.5" />
                    {t.bestFormation}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-72">
                  {t.bestFormationTooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
            <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5 hover:bg-green-50 hover:text-green-700 hover:border-green-300 text-xs sm:text-sm"
                >
                  <ClipboardCopy className="w-3.5 h-3.5 mr-1.5" />
                  {t.copyBbcode}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t.copyLineupAsBbcode}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="includeMatch"
                        checked={copyOptions.includeMatchHeader}
                        onCheckedChange={(checked) =>
                          setCopyOptions((prev) => ({ ...prev, includeMatchHeader: !!checked }))
                        }
                      />
                      <Label htmlFor="includeMatch" className="text-sm font-medium cursor-pointer">
                        {t.includeMatchHeader}
                      </Label>
                    </div>
                    
                    {copyOptions.includeMatchHeader && (
                      <div className="ml-6 space-y-3 p-3 bg-muted/50 rounded-lg border">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="homeTeam" className="text-xs">{t.homeTeam}</Label>
                            <Input
                              id="homeTeam"
                              value={matchInfo.homeTeam}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, homeTeam: e.target.value }))}
                              placeholder={t.opponentPlaceholder}
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="awayTeam" className="text-xs">{t.awayTeam}</Label>
                            <Input
                              id="awayTeam"
                              value={matchInfo.awayTeam}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, awayTeam: e.target.value }))}
                              placeholder={t.yourTeamPlaceholder}
                              className="h-8 text-sm"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="matchDate" className="text-xs">{t.date}</Label>
                            <Input
                              id="matchDate"
                              value={matchInfo.matchDate}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchDate: e.target.value }))}
                              placeholder="DD.MM.YYYY"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="matchTime" className="text-xs">{t.time}</Label>
                            <Input
                              id="matchTime"
                              value={matchInfo.matchTime}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchTime: e.target.value }))}
                              placeholder="HH:MM"
                              className="h-8 text-sm"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="matchId" className="text-xs">{t.matchIdOptional}</Label>
                          <Input
                            id="matchId"
                            value={matchInfo.matchId}
                            onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchId: e.target.value }))}
                            placeholder="e.g., 760914664"
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="includeReserves"
                        checked={copyOptions.includeReserves}
                        onCheckedChange={(checked) =>
                          setCopyOptions((prev) => ({ ...prev, includeReserves: !!checked }))
                        }
                      />
                      <Label htmlFor="includeReserves" className="text-sm font-medium cursor-pointer">
                        {t.includeReserves}
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="includeCaptain"
                        checked={copyOptions.includeCaptainAndSetPieces}
                        onCheckedChange={(checked) =>
                          setCopyOptions((prev) => ({ ...prev, includeCaptainAndSetPieces: !!checked }))
                        }
                      />
                      <Label htmlFor="includeCaptain" className="text-sm font-medium cursor-pointer">
                        {t.includeCaptainAndSetPieces}
                      </Label>
                    </div>
                  </div>
                </div>
                <DialogFooter className="mt-4">
                  <Button
                    onClick={handleCopyLineup}
                    className={copied ? 'bg-green-600 hover:bg-green-600' : ''}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        {t.copied}
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-4 h-4 mr-2" />
                        {t.copyToClipboard}
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex items-center justify-between gap-2 xl:justify-end">
            <div className="flex items-center border rounded-md" role="group" aria-label="View mode">
              <Button
                variant={viewMode === 'field' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-r-none"
                onClick={() => setViewMode('field')}
                aria-label="Field view"
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant={viewMode === 'basic' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-l-none"
                onClick={() => setViewMode('basic')}
                aria-label="Table list view"
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
            <Badge variant="outline" className="bg-background">
              {lineup.players.length}/11 {t.players}
            </Badge>
          </div>
        </div>

        {formationRecommendation && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm"
          >
            <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              {t.bestFit}: <span className="font-semibold">{formationRecommendation.name}</span>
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

            return (
              <TooltipProvider key={slot.position}>
                <Tooltip delayDuration={200}>
                  <TooltipTrigger asChild>
                    <motion.div
                      role="button"
                      tabIndex={0}
                      aria-label={`${t.position[slot.position]}: ${player ? `${player.firstName} ${player.lastName}` : t.selectForPosition}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePositionClick(slot.position);
                        }
                      }}
                      className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10 focus-visible:outline-2 focus-visible:outline-amber-300 focus-visible:outline-offset-4 rounded-2xl"
                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                      onClick={() => handlePositionClick(slot.position)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(slot.position)}
                      animate={{ 
                        scale: isSelected ? 1.18 : 1,
                        zIndex: isSelected ? 30 : 10
                      }}
                      whileHover={{ scale: 1.12 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    >
                      <div
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl flex flex-col items-center justify-center transition-all shadow-2xl ${
                          player
                            ? 'bg-slate-950/90 text-white border-2 border-emerald-400/80 shadow-emerald-950/50'
                            : isSelected
                            ? 'bg-amber-400 text-slate-950 border-2 border-amber-200 ring-4 ring-amber-400/40'
                            : 'bg-slate-900/50 text-white/90 border-2 border-white/30 backdrop-blur-md hover:bg-slate-900/70'
                        }`}
                      >
                        {player ? (
                          <>
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-gradient-to-r from-emerald-500 to-green-600 rounded-full border border-white/80 flex items-center justify-center shadow-lg">
                               <span className="text-[11px] font-semibold text-white tracking-tight">
                                 {calculatePlayerRating(player, slot.position, order, {
                                   tacticType: lineup.tacticType,
                                   playStyle: lineup.playStyle,
                                 }).toFixed(1)}
                               </span>
                            </div>
                            
                            <Shirt className="w-7 h-7 text-emerald-400 mb-0.5 mt-1" strokeWidth={1.75} aria-hidden="true" />
                            
                            <span className="text-[10px] font-semibold truncate max-w-15 px-1.5 py-0.5 bg-black/60 rounded-md leading-tight text-center text-emerald-100 border border-emerald-500/20">
                              {player.lastName.substring(0, 9)}
                            </span>
                            
                            {order !== 'normal' && (
                              <div className="absolute -bottom-2 right-0 bg-amber-500 text-slate-950 text-[9px] font-semibold px-1.5 py-0.5 rounded-full border border-white shadow-md">
                                {order.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col items-center">
                            <span className="text-xs font-semibold tracking-wide opacity-90">{slot.label}</span>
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
                      
                      {player && (
                        <motion.button
                          aria-label={`${t.remove} ${player.firstName} ${player.lastName}`}
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ scale: 1.25 }}
                          className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center text-white shadow-xl border-2 border-white z-30 cursor-pointer hover:bg-red-700 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeLineupPlayer(lineupId, slot.position);
                          }}
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </motion.button>
                      )}
                    </motion.div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-slate-900/95 text-slate-100 border border-slate-700/80 backdrop-blur-md shadow-2xl p-3">
                    <div className="text-sm">
                      <p className="font-semibold text-emerald-400">{t.position[slot.position]}</p>
                      {player && (
                        <div className="flex flex-col gap-1 mt-1.5">
                          <p className="text-white font-semibold text-base">
                            {player.firstName} {player.lastName}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-300">
                            {player.specialty !== 'none' && (
                              <Badge variant="secondary" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] h-4 px-1.5">
                                {t.specialty[player.specialty]}
                              </Badge>
                            )}
                            <span>TSI: <strong>{player.tsi.toLocaleString()}</strong></span>
                          </div>
                          {(() => {
                            const breakdown = getPlayerSuitabilityBreakdown(player, slot.position, order, {
                              tacticType: lineup.tacticType,
                              playStyle: lineup.playStyle,
                            });
                            return (
                              <p className="text-xs text-slate-400 mt-0.5">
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
            );
          })}
        </div>

        {/* Position Orders / Individual Instructions Card */}
        {lineup.players.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="border-border/60 overflow-hidden shadow-xs">
              <CardHeader className="pb-2.5 pt-3.5 bg-muted/20">
                <CardTitle className="text-xs sm:text-sm flex items-center justify-between uppercase tracking-wider text-muted-foreground font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-primary" />
                    {t.instructions}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs">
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
                            className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/40 border border-border/50 text-xs sm:text-sm"
                          >
                            <div className="truncate min-w-0 pr-1">
                              <span className="block text-[10px] font-semibold uppercase text-primary truncate">
                                {t.position[lp.position]}
                              </span>
                              <span className="font-semibold text-foreground truncate block">
                                {player.firstName} {player.lastName}
                              </span>
                            </div>
                            <Select
                              value={lp.order}
                              onValueChange={(value: PlayerOrder) =>
                                handleOrderChange(lp.position, value)
                              }
                            >
                              <SelectTrigger className="w-26 h-7.5 text-xs shrink-0 bg-background">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {getValidOrdersForPosition(lp.position).map((key) => (
                                  <SelectItem key={key} value={key} className="text-xs">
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-border/60 overflow-hidden shadow-xs">
              <CardHeader className="pb-2.5 pt-3.5 bg-muted/20">
                <CardTitle className="text-xs sm:text-sm flex items-center justify-between uppercase tracking-wider text-muted-foreground font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-primary" />
                    {t.expectedLineupRatings}
                  </span>
                  <Badge variant="outline" className="font-mono text-xs text-primary border-primary/20">
                    {t.overall}: {((teamRatings.rightDefense + teamRatings.centralDefense + teamRatings.leftDefense + teamRatings.midfield * 3 + teamRatings.rightAttack + teamRatings.centralAttack + teamRatings.leftAttack) / 7).toFixed(1)}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Defense Sector */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-blue-500/5 border border-blue-500/15 space-y-1.5">
                    <div className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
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
                    <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{t.midfield}</span>
                    </div>
                    <div className="text-center py-1">
                      <p className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {teamRatings.midfield.toFixed(1)}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                        {t.possessionAndControl}
                      </p>
                    </div>
                  </div>

                  {/* Attack Sector */}
                  <div className="p-2 sm:p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/15 space-y-1.5">
                    <div className="flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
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
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex-1 flex flex-col"
            >
              <Card className="border-primary h-full flex flex-col shadow-md overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/30">
                  <CardTitle className="text-sm flex items-center justify-between">
                    <span>{t.selectForPosition} <span className="text-primary">{t.position[selectedPosition]}</span></span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedPosition(null)} aria-label={t.close}>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <ScrollArea className="h-150 lg:h-[calc(100vh-300px)]">
                    <div className="p-4 space-y-2">
                      {rankedPlayersForSelectedPosition.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">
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
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex-1 flex flex-col"
            >
              <Card className="h-full flex flex-col overflow-hidden">
                <CardHeader className="pb-3 border-b bg-muted/30">
                  <CardTitle className="text-sm">{t.benchReserves}</CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <ScrollArea className="h-150 lg:h-[calc(100vh-300px)]">
                    <div className="p-4 space-y-2">
                      {availablePlayers.map((player) => (
                        <motion.div
                          layout
                          key={player.id}
                          className="flex items-center gap-3 p-3 rounded-lg bg-card border hover:border-primary/50 hover:shadow-md cursor-grab active:cursor-grabbing transition-all group"
                          draggable
                          onDragStart={() => handleDragStart(player.id)}
                          whileHover={{ scale: 1.02, x: 4 }}
                        >
                          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            <User className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {player.firstName} {player.lastName}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {player.form}</span>
                              <span className="w-px h-3 bg-border" />
                              <span>TSI: {player.tsi.toLocaleString()}</span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </ScrollArea>
                  <div className="p-3 bg-muted/20 border-t text-center">
                    <p className="text-xs text-muted-foreground">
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
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-accent hover:border-primary/30 transition-all cursor-pointer group"
      onClick={() => onSelect(player, order)}
    >
      <div className="relative w-10 h-10 shrink-0 rounded-full bg-muted flex items-center justify-center border group-hover:border-primary group-hover:bg-primary/10 transition-colors">
        <User className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
        <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center border-2 border-card">
          {rank}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">
          {player.firstName} {player.lastName}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
            {t.sortForm}: {player.form}
          </Badge>
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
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
      <Button size="sm" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity h-8">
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
      <span className="text-[9px] uppercase font-semibold text-muted-foreground tracking-wider truncate w-full">{label}</span>
      <p className={`text-sm sm:text-base font-semibold tabular-nums ${textColor}`}>
        {displayValue.toFixed(1)}
      </p>
    </div>
  );
}
