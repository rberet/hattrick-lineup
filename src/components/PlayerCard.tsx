'use client';

import { Player, Position } from '@/types/hattrick';
import { Badge } from '@/components/ui/badge';
import { getPrimarySkillForPosition, getRatingColor, calculatePlayerRating } from '@/lib/ratings';
import { User, Star, Zap, Activity, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface PlayerCardProps {
  player: Player;
  position?: Position;
  compact?: boolean;
  selected?: boolean;
  onClick?: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
}

const SPECIALTY_COLORS: Record<string, string> = {
  none: '',
  technical: 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  quick: 'bg-green-500/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
  powerful: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
  unpredictable: 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  head: 'bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
  regainer: 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
  support: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
};

export function PlayerCard({
  player,
  position,
  compact = false,
  selected = false,
  onClick,
  draggable = false,
  onDragStart,
}: PlayerCardProps) {
  const primarySkill = position ? getPrimarySkillForPosition(position) : 'playmaking';
  // Use the advanced rating calculation (supports imported ratings)
  const ratingValue = position ? calculatePlayerRating(player, position) : calculatePlayerRating(player, 'innerMidfield'); // Default to IM rating if no position
  
  const isInjured = player.injuryLevel > 0;
  const isBruised = player.injuryLevel === 0;
  const isSuspended = player.cards >= 2;
  const hasYellowCard = player.cards === 1;
  const isUnavailable = isInjured || isSuspended;

  if (compact) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.02 }}
        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border shadow-sm ${
          selected 
            ? 'bg-primary/10 border-primary ring-1 ring-primary' 
            : 'bg-card hover:bg-accent hover:border-accent-foreground/20 border-border'
        } ${isUnavailable ? 'opacity-60 grayscale' : ''}`}
        onClick={onClick}
        draggable={draggable}
        onDragStart={onDragStart as any} // eslint-disable-line @typescript-eslint/no-explicit-any
      >
        <div className="w-10 h-10 rounded-full bg-linear-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border border-border shadow-inner relative">
          <User className="w-5 h-5 text-muted-foreground" />
          {player.positionRatings && (
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500 border border-white flex items-center justify-center">
              <Star className="w-2 h-2 text-white fill-current" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate text-foreground">
            {player.firstName} {player.lastName}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md bg-muted ${getRatingColor(ratingValue)}`}>
              {ratingValue.toFixed(1)}
            </span>
            {player.specialty !== 'none' && (
              <span className={`text-[10px] uppercase font-bold px-1.5 rounded-sm border ${SPECIALTY_COLORS[player.specialty]}`}>
                {player.specialty.substring(0, 3)}
              </span>
            )}
            <div className="flex items-center gap-1 ml-auto">
              {isInjured && (
                <div className="flex items-center text-[10px] font-bold text-red-600 bg-red-100 px-1 rounded-sm border border-red-200">
                  <Plus className="w-2.5 h-2.5 mr-0.5" />
                  {player.injuryLevel}
                </div>
              )}
              {isBruised && (
                <div className="flex items-center text-[10px] font-bold text-orange-600 bg-orange-100 px-1 rounded-sm border border-orange-200" title="Bruised (Playable)">
                  <Plus className="w-2.5 h-2.5 mr-0.5" />
                  0
                </div>
              )}
              {hasYellowCard && <div className="w-2.5 h-3.5 bg-yellow-400 rounded-sm border border-yellow-600" />}
              {isSuspended && <div className="w-2.5 h-3.5 bg-red-500 rounded-sm border border-red-700" />}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`relative group overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all ${
        selected ? 'ring-2 ring-primary border-primary shadow-md' : 'hover:shadow-lg hover:border-primary/50'
      } ${isUnavailable ? 'opacity-70' : ''}`}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart as any} // eslint-disable-line @typescript-eslint/no-explicit-any
    >
      {/* Card Header Background Pattern */}
      <div className="absolute top-0 left-0 right-0 h-28 bg-linear-to-br from-primary/10 to-transparent pointer-events-none" />
      
      <div className="p-5 relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-linear-to-br from-gray-100 to-white dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border-2 border-border shadow-sm">
                <User className="w-7 h-7 text-muted-foreground" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-background border border-border flex items-center justify-center text-xs font-bold shadow-sm">
                {player.age}
              </div>
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">
                {player.firstName} <br />
                {player.lastName}
              </h3>
              <div className="flex flex-col gap-0.5 mt-1">
                <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <span className="font-mono text-xs text-foreground">{player.tsi.toLocaleString()}</span> TSI
                </p>
                {/* Personality Traits */}
                {(player.agreeability || player.aggressiveness || player.honesty) && (
                  <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground/80 mt-0.5">
                    <span title={player.agreeability} className="truncate max-w-15">{player.agreeability}</span>
                    <span>•</span>
                    <span title={player.aggressiveness} className="truncate max-w-15">{player.aggressiveness}</span>
                    <span>•</span>
                    <span title={player.honesty} className="truncate max-w-15">{player.honesty}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-1.5">
            {player.specialty !== 'none' && (
              <Badge variant="outline" className={`text-[10px] uppercase tracking-wider border ${SPECIALTY_COLORS[player.specialty]}`}>
                <Star className="w-3 h-3 mr-1" />
                {player.specialty}
              </Badge>
            )}
            <div className="flex items-center gap-1">
              {isInjured && (
                <Badge variant="destructive" className="h-5 px-1.5 text-[10px] bg-red-600 hover:bg-red-700">
                  <Plus className="w-3 h-3 mr-0.5" />
                  {player.injuryLevel}
                </Badge>
              )}
              {isBruised && (
                <Badge variant="outline" className="h-5 px-1.5 text-[10px] text-orange-600 border-orange-200 bg-orange-50 hover:bg-orange-100" title="Bruised (Playable)">
                  <Plus className="w-3 h-3 mr-0.5" />
                  0
                </Badge>
              )}
              {hasYellowCard && (
                <div className="w-4 h-5 bg-yellow-400 rounded-sm border border-yellow-600 shadow-sm transform -rotate-6" title="Yellow Card" />
              )}
              {isSuspended && (
                <div className="w-4 h-5 bg-red-500 rounded-sm border border-red-700 shadow-sm transform -rotate-6" title="Suspended" />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Primary Stats Grid */}
          <div className="grid grid-cols-4 gap-2 p-3 bg-muted/50 rounded-lg border border-border/50">
            <SkillDisplay label="FOR" value={player.form} icon={<Activity className="w-3 h-3" />} />
            <SkillDisplay label="STA" value={player.skills.stamina} icon={<Zap className="w-3 h-3" />} />
            <SkillDisplay label="EXP" value={player.experience} icon={<Star className="w-3 h-3" />} />
            <div className="flex flex-col items-center justify-center relative">
              <span className="text-[10px] uppercase text-muted-foreground font-semibold">Rating</span>
              <span className={`text-lg font-black ${getRatingColor(ratingValue)}`}>
                {ratingValue.toFixed(1)}
              </span>
              {player.positionRatings && (
                <div className="absolute -top-1 -right-1 text-[8px] text-blue-500 font-bold" title="Imported Rating Available">
                  ★
                </div>
              )}
            </div>
          </div>

          {/* Skills Breakdown */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
             <div className="space-y-1">
                <SkillRow label="Keeper" value={player.skills.keeper} highlight={primarySkill === 'keeper'} />
                <SkillRow label="Defending" value={player.skills.defending} highlight={primarySkill === 'defending'} />
                <SkillRow label="Playmaking" value={player.skills.playmaking} highlight={primarySkill === 'playmaking'} />
                <SkillRow label="Winger" value={player.skills.winger} highlight={primarySkill === 'winger'} />
             </div>
             <div className="space-y-1">
                <SkillRow label="Passing" value={player.skills.passing} />
                <SkillRow label="Scoring" value={player.skills.scoring} highlight={primarySkill === 'scoring'} />
                <SkillRow label="Set Pieces" value={player.skills.setPieces} />
             </div>
          </div>
        </div>
      </div>
      
      {/* Decorative bottom bar */}
      <div className={`h-1 w-full ${selected ? 'bg-primary' : 'bg-muted-foreground/20'}`} />
    </motion.div>
  );
}

function SkillDisplay({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-0.5">
      <div className="flex items-center gap-1 text-[10px] uppercase text-muted-foreground font-semibold">
        {icon}
        {label}
      </div>
      <span className="text-lg font-bold text-foreground tabular-nums">
        {value}
      </span>
    </div>
  );
}

function SkillRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between px-2 py-1 rounded ${highlight ? 'bg-primary/10' : ''}`}>
      <span className={`text-xs ${highlight ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>
        {label}
      </span>
      <span className={`text-sm font-bold tabular-nums ${getRatingColor(value)}`}>
        {value.toFixed(1)}
      </span>
    </div>
  );
}
