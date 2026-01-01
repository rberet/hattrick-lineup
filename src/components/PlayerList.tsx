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
import { Search, SortAsc, SortDesc, Users, AlertTriangle, Filter } from 'lucide-react';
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
  const { players } = useAppStore();
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('rating'); // Default to rating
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
          <h3 className="text-xl font-semibold mb-2">No Players Found</h3>
          <p className="text-muted-foreground max-w-sm mx-auto">
            Your roster is empty. Import your Hattrick team data to get started with lineup building.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 bg-card p-4 rounded-xl border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-background"
          />
        </div>
        <div className="flex gap-2 items-center overflow-x-auto pb-1 md:pb-0">
          <Filter className="w-4 h-4 text-muted-foreground hidden md:block" />
          <Select value={sortField} onValueChange={(v: SortField) => setSortField(v)}>
            <SelectTrigger className="w-36 h-10 bg-background">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tsi">TSI (Value)</SelectItem>
              <SelectItem value="form">Form</SelectItem>
              <SelectItem value="age">Age</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="keeper">GK Skill</SelectItem>
              <SelectItem value="defending">Defense</SelectItem>
              <SelectItem value="playmaking">Playmaking</SelectItem>
              <SelectItem value="winger">Winger</SelectItem>
              <SelectItem value="passing">Passing</SelectItem>
              <SelectItem value="scoring">Scoring</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
            className="h-10 w-10 shrink-0 bg-background"
          >
            {sortDirection === 'asc' ? (
              <SortAsc className="w-4 h-4" />
            ) : (
              <SortDesc className="w-4 h-4" />
            )}
          </Button>
          
          {unavailableCount > 0 && (
            <>
              <div className="w-px h-6 bg-border mx-1 hidden md:block" />
              <Button
                variant={showUnavailable ? "secondary" : "outline"}
                size="sm"
                className={`h-10 px-3 shrink-0 ${!showUnavailable ? 'text-muted-foreground' : ''}`}
                onClick={() => setShowUnavailable(!showUnavailable)}
              >
                <AlertTriangle className={`w-4 h-4 mr-2 ${showUnavailable ? 'text-yellow-500' : ''}`} />
                <span className="hidden sm:inline">Unavailable</span>
                <Badge variant="secondary" className="ml-2 h-5 min-w-5 px-1 bg-background">
                  {unavailableCount}
                </Badge>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between text-sm px-1">
        <span className="text-muted-foreground font-medium">
          Showing {filteredPlayers.length} players
        </span>
      </div>

      {/* Player Grid */}
      <ScrollArea className="h-[calc(100vh-350px)] pr-4 -mr-4">
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 pb-4"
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
          <div className="py-12 text-center text-muted-foreground">
            <p>No players match your search criteria</p>
            <Button 
              variant="link" 
              onClick={() => {
                setSearch('');
                setShowUnavailable(true);
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
