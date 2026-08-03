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
import { FORMATIONS, getFormationById, POSITION_LABELS, ORDER_LABELS, getValidOrdersForPosition } from '@/lib/formations';
import { useAppStore } from '@/lib/store';
import {
  calculateTeamRatings,
  getRatingColor,
  optimizeLineup,
  calculatePlayerRating,
  getPlayerSuitabilityBreakdown,
  getBestOrderForPosition,
  rankFormationsForPlayers,
  RatingContext,
} from '@/lib/ratings';
import { User, X, RotateCcw, Shield, Swords, Target, Sparkles, Shirt, Plus, ClipboardCopy, Check, LayoutGrid, List, Trophy } from 'lucide-react';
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
        Select or create a lineup to start building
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
        <div className="flex flex-col gap-3 bg-card p-3 rounded-xl border shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={lineup.formation}
              onValueChange={handleFormationChange}
            >
              <SelectTrigger className="w-32 bg-background">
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
              className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Clear
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAutoOptimize}
              className="bg-primary/10 text-primary hover:bg-primary/20 border-primary/20 shadow-none"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Auto-Optimize
            </Button>
            <TooltipProvider>
              <Tooltip delayDuration={250}>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleBestFormation}
                    disabled={!players.some((player) => player.injuryLevel <= 0 && player.cards < 2)}
                  >
                    <Trophy className="w-4 h-4 mr-2" />
                    Best formation
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-72">
                  Compares every formation using the available players in your library, current tactic, and play style.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="hover:bg-green-50 hover:text-green-700 hover:border-green-300"
                >
                  <ClipboardCopy className="w-4 h-4 mr-2" />
                  Copy BBCode
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Copy Lineup as BBCode</DialogTitle>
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
                        Include match header
                      </Label>
                    </div>
                    
                    {copyOptions.includeMatchHeader && (
                      <div className="ml-6 space-y-3 p-3 bg-muted/50 rounded-lg border">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="homeTeam" className="text-xs">Home Team</Label>
                            <Input
                              id="homeTeam"
                              value={matchInfo.homeTeam}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, homeTeam: e.target.value }))}
                              placeholder="Opponent"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="awayTeam" className="text-xs">Away Team</Label>
                            <Input
                              id="awayTeam"
                              value={matchInfo.awayTeam}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, awayTeam: e.target.value }))}
                              placeholder="Your Team"
                              className="h-8 text-sm"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="matchDate" className="text-xs">Date</Label>
                            <Input
                              id="matchDate"
                              value={matchInfo.matchDate}
                              onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchDate: e.target.value }))}
                              placeholder="DD.MM.YYYY"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="matchTime" className="text-xs">Time</Label>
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
                          <Label htmlFor="matchId" className="text-xs">Match ID (optional)</Label>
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
                        Include reserves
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
                        Include captain & set pieces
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
                        Copied!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-4 h-4 mr-2" />
                        Copy to Clipboard
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex items-center justify-between gap-2 xl:justify-end">
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === 'field' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-r-none"
                onClick={() => setViewMode('field')}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'basic' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-8 px-2 rounded-l-none"
                onClick={() => setViewMode('basic')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            <Badge variant="outline" className="bg-background">
              {lineup.players.length}/11 Players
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
              Best fit: <strong>{formationRecommendation.name}</strong>
            </span>
            <span className="text-muted-foreground">
              {formationRecommendation.filledSlots}/11 positions filled - average fit{' '}
              {formationRecommendation.averageScore.toFixed(1)}
            </span>
          </div>
        )}

        {viewMode === 'basic' ? (
          <BasicLineupView lineupId={lineupId} />
        ) : (
          <>
        {/* Football Field */}
        <div className="relative aspect-3/4 bg-green-600 rounded-2xl overflow-hidden border-8 border-white/20 shadow-2xl">
          {/* Field Pattern/Grass */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-size-[4rem_4rem] opacity-30" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.2)_100%)]" />
          
          {/* Stripes */}
          <div className="absolute inset-0 flex flex-col">
             {Array.from({ length: 12 }).map((_, i) => (
               <div key={i} className={`flex-1 ${i % 2 === 0 ? 'bg-white/5' : 'bg-transparent'}`} />
             ))}
          </div>

          {/* Field markings */}
          <div className="absolute inset-0 opacity-80 pointer-events-none">
            {/* Center circle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-white/70 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-white/70 rounded-full" />
            {/* Center line */}
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white/70" />
            {/* Penalty areas */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 border-2 border-t-0 border-white/70 bg-white/5" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 h-32 border-2 border-b-0 border-white/70 bg-white/5" />
            {/* Goal areas */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-12 border-2 border-t-0 border-white/70" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-12 border-2 border-b-0 border-white/70" />
            {/* Corner arcs */}
            <div className="absolute top-0 left-0 w-8 h-8 border-b-2 border-r-2 border-white/70 rounded-br-full" />
            <div className="absolute top-0 right-0 w-8 h-8 border-b-2 border-l-2 border-white/70 rounded-bl-full" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-t-2 border-r-2 border-white/70 rounded-tr-full" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-t-2 border-l-2 border-white/70 rounded-tl-full" />
          </div>

          {/* Player positions */}
          {formation.slots.map((slot) => {
            const player = getPlayerAtPosition(slot.position);
            const order = getOrderAtPosition(slot.position);
            const isSelected = selectedPosition === slot.position;

            return (
              <TooltipProvider key={slot.position}>
                <Tooltip delayDuration={300}>
                  <TooltipTrigger asChild>
                    <motion.div
                      className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10`}
                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                      onClick={() => handlePositionClick(slot.position)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(slot.position)}
                      animate={{ 
                        scale: isSelected ? 1.15 : 1,
                        zIndex: isSelected ? 20 : 10
                      }}
                      whileHover={{ scale: 1.1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    >
                      <div
                        className={`relative w-16 h-16 rounded-full flex flex-col items-center justify-center transition-all shadow-xl ${
                          player
                            ? 'bg-white text-gray-900 border-2 border-white'
                            : isSelected
                            ? 'bg-yellow-400 text-yellow-900 border-2 border-yellow-200'
                            : 'bg-black/30 text-white/80 border-2 border-white/30 backdrop-blur-sm hover:bg-black/40'
                        }`}
                      >
                        {player ? (
                          <>
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-linear-to-b from-blue-500 to-blue-700 rounded-full border border-white flex items-center justify-center shadow-sm">
                               <span className="text-[10px] font-bold text-white">
                                 {calculatePlayerRating(player, slot.position, order, {
                                   tacticType: lineup.tacticType,
                                   playStyle: lineup.playStyle,
                                 }).toFixed(1)}
                               </span>
                            </div>
                            
                            <Shirt className="w-8 h-8 text-blue-900/80 mb-0.5" strokeWidth={1.5} />
                            
                            <span className="text-[10px] font-bold truncate max-w-14 px-1 bg-white/90 rounded-sm leading-tight text-center">
                              {player.lastName.substring(0, 8)}
                            </span>
                            
                            {order !== 'normal' && (
                              <div className="absolute -bottom-2 right-0 bg-orange-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-white shadow-sm">
                                {order.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col items-center">
                            <span className="text-xs font-bold opacity-80">{slot.label}</span>
                          </div>
                        )}
                        
                        {/* Position Indicator Ring */}
                        {isSelected && (
                          <motion.div 
                            layoutId="selection-ring"
                            className="absolute inset-0 rounded-full ring-4 ring-yellow-400/50 ring-offset-2 ring-offset-black/20"
                            transition={{ duration: 0.2 }}
                          />
                        )}
                      </div>
                      
                      {player && (
                        <motion.button
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ scale: 1.2 }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg border-2 border-white z-20 cursor-pointer hover:bg-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeLineupPlayer(lineupId, slot.position);
                          }}
                        >
                          <X className="w-3 h-3" />
                        </motion.button>
                      )}
                    </motion.div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-popover/95 backdrop-blur-sm">
                    <div className="text-sm">
                      <p className="font-semibold">{POSITION_LABELS[slot.position]}</p>
                      {player && (
                        <div className="flex flex-col gap-1 mt-1">
                          <p className="text-primary font-bold">
                            {player.firstName} {player.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {player.specialty !== 'none' && <Badge variant="secondary" className="mr-1 text-[10px] h-4 px-1">{player.specialty}</Badge>}
                            TSI: {player.tsi.toLocaleString()}
                          </p>
                          {(() => {
                            const breakdown = getPlayerSuitabilityBreakdown(player, slot.position, order, {
                              tacticType: lineup.tacticType,
                              playStyle: lineup.playStyle,
                            });
                            return (
                              <p className="text-xs text-muted-foreground">
                                Base {breakdown.baseRating.toFixed(1)} + tactic {breakdown.tacticBonus.toFixed(1)} + style {breakdown.playStyleBonus.toFixed(1)}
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

        {/* Team Ratings */}
        {teamRatings && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader className="pb-3 pt-4">
                <CardTitle className="text-sm flex items-center gap-2 uppercase tracking-wider text-muted-foreground">
                  <Target className="w-4 h-4" />
                  Expected Ratings
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="grid grid-cols-7 gap-2 text-center">
                  <RatingDisplay
                    label="L.Def"
                    value={teamRatings.leftDefense}
                    icon={<Shield className="w-3 h-3" />}
                  />
                  <RatingDisplay
                    label="C.Def"
                    value={teamRatings.centralDefense}
                    icon={<Shield className="w-3 h-3" />}
                  />
                  <RatingDisplay
                    label="R.Def"
                    value={teamRatings.rightDefense}
                    icon={<Shield className="w-3 h-3" />}
                  />
                  <RatingDisplay
                    label="Mid"
                    value={teamRatings.midfield}
                    highlight
                  />
                  <RatingDisplay
                    label="L.Att"
                    value={teamRatings.leftAttack}
                    icon={<Swords className="w-3 h-3" />}
                  />
                  <RatingDisplay
                    label="C.Att"
                    value={teamRatings.centralAttack}
                    icon={<Swords className="w-3 h-3" />}
                  />
                  <RatingDisplay
                    label="R.Att"
                    value={teamRatings.rightAttack}
                    icon={<Swords className="w-3 h-3" />}
                  />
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
                    <span>Select for <span className="text-primary">{POSITION_LABELS[selectedPosition]}</span></span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedPosition(null)}>
                      <X className="w-3 h-3" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <ScrollArea className="h-150 lg:h-[calc(100vh-300px)]">
                    <div className="p-4 space-y-2">
                      {rankedPlayersForSelectedPosition.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">
                          No available players fit for this position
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
                  <CardTitle className="text-sm">Bench / Reserves</CardTitle>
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
                            <p className="text-sm font-bold truncate">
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
                      Drag players to the field or click a position
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Position Orders */}
        {lineup.players.length > 0 && (
          <Card>
            <CardHeader className="pb-2 pt-3">
              <CardTitle className="text-sm">Instructions</CardTitle>
            </CardHeader>
            <CardContent className="py-2">
              <ScrollArea className="h-32 pr-4">
                <div className="space-y-2 pb-2">
                  {lineup.players
                    .filter((lp) => lp.position !== 'keeper')
                    .map((lp) => {
                      const player = players.find((p) => p.id === lp.playerId);
                      if (!player) return null;
                      
                      return (
                        <div
                          key={lp.position}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="truncate flex-1 text-muted-foreground">
                            <span className="font-semibold text-foreground mr-1">{POSITION_LABELS[lp.position]}:</span>
                            {player.lastName}
                          </span>
                          <Select
                            value={lp.order}
                            onValueChange={(value: PlayerOrder) =>
                              handleOrderChange(lp.position, value)
                            }
                          >
                            <SelectTrigger className="w-28 h-7 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {getValidOrdersForPosition(lp.position).map((key) => (
                                <SelectItem key={key} value={key} className="text-xs">
                                  {ORDER_LABELS[key]}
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
        )}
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
        <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center border-2 border-card">
          {rank}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">
          {player.firstName} {player.lastName}
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
            Form: {player.form}
          </Badge>
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
            {score.toFixed(1)} · {ORDER_LABELS[order]}
          </Badge>
          {player.specialty !== 'none' && (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px] font-normal">
              {player.specialty}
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
        Select
      </Button>
    </motion.div>
  );
}

function RatingDisplay({
  label,
  value,
  highlight = false,
  icon,
}: {
  label: string;
  value: number;
  highlight?: boolean;
  icon?: React.ReactNode;
}) {
  const displayValue = Math.round(value * 10) / 10;
  
  return (
    <div className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${highlight ? 'bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-muted'}`}>
      <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
        {icon}
        <span className="text-[10px] uppercase font-bold tracking-wider">{label}</span>
      </div>
      <p className={`text-lg font-black ${getRatingColor(displayValue / 2)}`}>
        {displayValue.toFixed(1)}
      </p>
    </div>
  );
}
