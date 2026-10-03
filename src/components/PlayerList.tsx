'use client';

import { useState, useMemo } from 'react';
import { Player, Position } from '@/types/hattrick';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlayerCard } from '@/components/PlayerCard';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { Search, SortAsc, SortDesc, Users, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type SortField = 'name' | 'age' | 'form' | 'tsi' | 'keeper' | 'defending' | 'playmaking' | 'winger' | 'passing' | 'scoring' | 'rating';
type SortDirection = 'asc' | 'desc';

interface PlayerListProps {
  onPlayerSelect?: (player: Player) => void;
  selectedPlayerId?: string;
  filterPosition?: Position;
}

// Helper to find max rating for a player
function getMaxPlayerRating(player: Player): number {
  if (player.positionRatings) {
    return Math.max(...Object.values(player.positionRatings));
  }
  // Fallback to max skill if no ratings imported
  return Math.max(
    player.skills.keeper,
    player.skills.defending,
    player.skills.playmaking,
    player.skills.winger,
    player.skills.scoring
  );
}

export function PlayerList({ onPlayerSelect, selectedPlayerId, filterPosition }: PlayerListProps) {
  const players = useAppStore((s) => s.players);
  const t = useI18n();
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('rating');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showUnavailable, setShowUnavailable] = useState(true);

  const filteredPlayers = useMemo(() => {
    let result = [...players];

    // Filter by search
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.firstName.toLowerCase().includes(searchLower) ||
          p.lastName.toLowerCase().includes(searchLower) ||
          p.nickname?.toLowerCase().includes(searchLower)
      );
    }

    // Filter unavailable
    if (!showUnavailable) {
      result = result.filter((p) => p.injuryLevel <= 0 && p.cards < 2);
    }

    // Sort
    result.sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      switch (sortField) {
        case 'name':
          aVal = `${a.lastName} ${a.firstName}`;
          bVal = `${b.lastName} ${b.firstName}`;
          break;
        case 'age':
          aVal = a.age * 112 + a.ageDays;
          bVal = b.age * 112 + b.ageDays;
          break;
        case 'form':
          aVal = a.form;
          bVal = b.form;
          break;
        case 'tsi':
          aVal = a.tsi;
          bVal = b.tsi;
          break;
        case 'keeper':
          aVal = a.skills.keeper;
          bVal = b.skills.keeper;
          break;
        case 'defending':
          aVal = a.skills.defending;
          bVal = b.skills.defending;
          break;
        case 'playmaking':
          aVal = a.skills.playmaking;
          bVal = b.skills.playmaking;
          break;
        case 'winger':
          aVal = a.skills.winger;
          bVal = b.skills.winger;
          break;
        case 'passing':
          aVal = a.skills.passing;
          bVal = b.skills.passing;
          break;
        case 'scoring':
          aVal = a.skills.scoring;
          bVal = b.skills.scoring;
          break;
        case 'rating':
          aVal = getMaxPlayerRating(a);
          bVal = getMaxPlayerRating(b);
          break;
        default:
          aVal = a.tsi;
          bVal = b.tsi;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return sortDirection === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });

    return result;
  }, [players, search, sortField, sortDirection, showUnavailable]);

  const unavailableCount = useMemo(() => {
    return players.filter((p) => p.injuryLevel > 0 || p.cards >= 2).length;
  }, [players]);

  if (players.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <Users className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-normal mb-2">{t.noPlayersTitle}</h3>
          <p className="text-muted-foreground max-w-sm mx-auto text-sm">
            {t.noPlayersBody}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-3 sm:gap-4 bg-card p-3 sm:p-4 rounded-xl border shadow-xs">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 sm:h-10 bg-background text-xs sm:text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={sortField} onValueChange={(v: SortField) => setSortField(v)}>
            <SelectTrigger aria-label={t.sortBy} className="w-32 sm:w-40 h-9 sm:h-10 bg-background text-xs sm:text-sm">
              <SelectValue placeholder={t.sortBy} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">{t.sortBestRating}</SelectItem>
              <SelectItem value="tsi">{t.sortTsi}</SelectItem>
              <SelectItem value="form">{t.sortForm}</SelectItem>
              <SelectItem value="age">{t.sortAge}</SelectItem>
              <SelectItem value="name">{t.sortName}</SelectItem>
              <SelectItem value="keeper">{t.skill.keeper}</SelectItem>
              <SelectItem value="defending">{t.skill.defending}</SelectItem>
              <SelectItem value="playmaking">{t.skill.playmaking}</SelectItem>
              <SelectItem value="winger">{t.skill.winger}</SelectItem>
              <SelectItem value="passing">{t.skill.passing}</SelectItem>
              <SelectItem value="scoring">{t.skill.scoring}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
            className="h-9 sm:h-10 w-9 sm:w-10 shrink-0 bg-background"
            title={sortDirection === 'asc' ? t.ascending : t.descending}
            aria-label={sortDirection === 'asc' ? t.ascending : t.descending}
          >
            {sortDirection === 'asc' ? (
              <SortAsc className="w-4 h-4" aria-hidden="true" />
            ) : (
              <SortDesc className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>
          
          {unavailableCount > 0 && (
            <Button
              variant={showUnavailable ? "secondary" : "outline"}
              size="sm"
              className={`h-9 sm:h-10 px-3 shrink-0 text-xs sm:text-sm ${!showUnavailable ? 'text-muted-foreground' : ''}`}
              onClick={() => setShowUnavailable(!showUnavailable)}
              aria-pressed={!showUnavailable}
            >
              <AlertTriangle className={`w-3.5 h-3.5 mr-1.5 ${showUnavailable ? 'text-amber-500' : ''}`} aria-hidden="true" />
              <span>{t.unavailable}</span>
              <Badge variant="secondary" className="ml-1.5 h-5 min-w-5 px-1 bg-background font-mono text-[10px]">
                {unavailableCount}
              </Badge>
            </Button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm px-1">
        <span className="text-muted-foreground font-normal flex items-center gap-1.5">
          {t.showingOf} <span className="font-normal text-foreground">{filteredPlayers.length}</span> {t.of} {players.length} {t.players}
        </span>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground px-2 py-0.5 text-[10px] sm:text-xs">
            {t.avgTsi}: <span className="text-foreground ml-1 font-mono font-normal">{Math.round(players.reduce((acc, p) => acc + p.tsi, 0) / (players.length || 1)).toLocaleString()}</span>
          </Badge>
          <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground px-2 py-0.5 text-[10px] sm:text-xs">
            {t.avgAge}: <span className="text-foreground ml-1 font-mono font-normal">{(players.reduce((acc, p) => acc + p.age, 0) / (players.length || 1)).toFixed(1)}</span>
          </Badge>
        </div>
      </div>

      {/* Player Grid */}
      <ScrollArea className="h-[calc(100vh-320px)] pr-2 sm:pr-3 -mr-2 sm:-mr-3">
        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4 pb-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredPlayers.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                position={filterPosition}
                selected={player.id === selectedPlayerId}
                onClick={() => onPlayerSelect?.(player)}
              />
            ))}
          </AnimatePresence>
        </motion.div>
        
        {filteredPlayers.length === 0 && (
          <div className="py-12 text-center text-muted-foreground text-sm">
            <p>{t.noMatchFilters}</p>
            <Button 
              variant="link" 
              onClick={() => {
                setSearch('');
                setShowUnavailable(true);
              }}
              className="mt-1"
            >
              {t.resetFilters}
            </Button>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
