'use client';

import { Player, Position } from '@/types/hattrick';
import { Badge } from '@/components/ui/badge';
import { getPrimarySkillForPosition, getRatingColor, calculatePlayerRating } from '@/lib/ratings';
import { useI18n } from '@/lib/i18n';
import { User, Star, Zap, Activity, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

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
  technical: 'bg-blue-500/20 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
  quick: 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
  powerful: 'bg-rose-500/20 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700',
  unpredictable: 'bg-purple-500/20 text-purple-800 dark:text-purple-200 border-purple-300 dark:border-purple-700',
  head: 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700',
  regainer: 'bg-teal-500/20 text-teal-800 dark:text-teal-200 border-teal-300 dark:border-teal-700',
  support: 'bg-yellow-500/20 text-yellow-900 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700',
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
  const t = useI18n();
  const primarySkill = position ? getPrimarySkillForPosition(position) : 'playmaking';
  const ratingValue = position ? calculatePlayerRating(player, position) : calculatePlayerRating(player, 'innerMidfield');
  
  const isInjured = player.injuryLevel > 0;
  const isBruised = player.injuryLevel === 0;
  const isSuspended = player.cards >= 2;
  const hasYellowCard = player.cards === 1;
  const isUnavailable = isInjured || isSuspended;

  const interactiveProps = onClick
    ? {
        role: 'button' as const,
        tabIndex: 0,
        'aria-pressed': selected,
        'aria-label': `${player.firstName} ${player.lastName}`,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        },
      }
    : {};

  if (compact) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.02 }}
        className={`flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl cursor-pointer transition-all border shadow-xs min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
          selected 
            ? 'bg-primary/10 border-primary ring-1 ring-primary' 
            : 'bg-card hover:bg-accent hover:border-accent-foreground/20 border-border'
        } ${isUnavailable ? 'opacity-70 grayscale' : ''}`}
        onClick={onClick}
        draggable={draggable}
        onDragStart={onDragStart as any} // eslint-disable-line @typescript-eslint/no-explicit-any
        {...interactiveProps}
      >
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border border-border shadow-inner relative shrink-0">
          <User className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" aria-hidden="true" />
          {player.positionRatings && (
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-blue-600 border border-white flex items-center justify-center" title={t.importedRatingsAvailable}>
              <Star className="w-2 h-2 text-white fill-current" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-normal truncate text-foreground leading-tight">
            {player.firstName} {player.lastName}
          </p>
          <div className="flex items-center gap-1.5 mt-1 min-w-0">
            <span className={`text-[10px] sm:text-xs font-normal px-1.5 py-0.5 rounded-md bg-muted tabular-nums shrink-0 ${getRatingColor(ratingValue)}`}>
              {ratingValue.toFixed(1)}
            </span>
            {player.specialty !== 'none' && (
              <span
                className={`text-[10px] uppercase font-normal px-1 py-0.5 rounded-xs border truncate max-w-16 ${SPECIALTY_COLORS[player.specialty]}`}
                title={t.specialty[player.specialty]}
              >
                {t.specialty[player.specialty].substring(0, 3)}
              </span>
            )}
            <div className="flex items-center gap-1 ml-auto shrink-0">
              {isInjured && (
                <div className="flex items-center text-[10px] font-normal text-red-700 dark:text-red-200 bg-red-100 dark:bg-red-950/70 px-1 py-0.5 rounded-xs border border-red-300 dark:border-red-800">
                  <Plus className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                  {player.injuryLevel}
                </div>
              )}
              {isBruised && (
                <div className="flex items-center text-[10px] font-normal text-orange-800 dark:text-orange-200 bg-orange-100 dark:bg-orange-950/70 px-1 py-0.5 rounded-xs border border-orange-300 dark:border-orange-800" title={t.bruisedTitle}>
                  <Plus className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                  0
                </div>
              )}
              {hasYellowCard && <div className="w-2.5 h-3.5 bg-yellow-400 rounded-xs border border-yellow-600" title={t.yellowCard} aria-label={t.yellowCard} />}
              {isSuspended && <div className="w-2.5 h-3.5 bg-red-600 rounded-xs border border-red-800" title={t.suspended} aria-label={t.suspended} />}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className={`relative group overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-all min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
        selected ? 'ring-2 ring-primary border-primary shadow-md' : 'hover:shadow-md hover:border-primary/50'
      } ${isUnavailable ? 'opacity-70' : ''}`}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart as any} // eslint-disable-line @typescript-eslint/no-explicit-any
      {...interactiveProps}
    >
      {/* Card Header Background Pattern */}
      <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent pointer-events-none" />
      
      <div className="p-3.5 sm:p-4.5 relative">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="relative shrink-0">
              <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-gradient-to-br from-gray-100 to-white dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border-2 border-border shadow-xs">
                <User className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground" />
              </div>
              <div className="absolute -bottom-1 -right-1 px-1 py-0.5 rounded-md bg-background border border-border text-[10px] font-normal shadow-xs tabular-nums" title={`${t.ageTitle}: ${player.age} · ${player.ageDays} ${t.daysShort}`}>
                {player.age}{t.ageSuffix}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-normal text-sm sm:text-base leading-tight group-hover:text-primary transition-colors truncate" title={`${player.firstName} ${player.lastName}`}>
                {player.firstName} {player.lastName}
              </h3>
              <div className="flex flex-col gap-0.5 mt-1">
                <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
                  <span className="font-mono font-normal text-foreground tabular-nums">{player.tsi.toLocaleString()}</span> TSI
                </p>
                {/* Personality Traits */}
                {(player.agreeability || player.aggressiveness || player.honesty) && (
                  <div className="flex flex-wrap items-center gap-1 text-[9px] text-muted-foreground/90 mt-0.5">
                    {player.agreeability && (
                      <span className="px-1.5 py-0.5 rounded-xs bg-muted/70 text-foreground/80 font-normal truncate max-w-20" title={`${t.agreeability}: ${player.agreeability}`}>
                        {player.agreeability}
                      </span>
                    )}
                    {player.aggressiveness && (
                      <span className="px-1.5 py-0.5 rounded-xs bg-muted/70 text-foreground/80 font-normal truncate max-w-20" title={`${t.aggressiveness}: ${player.aggressiveness}`}>
                        {player.aggressiveness}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-1 shrink-0">
            {player.specialty !== 'none' && (
              <Badge variant="outline" className={`text-[9px] sm:text-[10px] uppercase font-normal tracking-wider border px-1.5 py-0.5 ${SPECIALTY_COLORS[player.specialty]}`}>
                <Star className="w-2.5 h-2.5 mr-1 shrink-0" />
                <span className="truncate max-w-16 sm:max-w-none">{t.specialty[player.specialty]}</span>
              </Badge>
            )}
            <div className="flex items-center gap-1">
              {isInjured && (
                <Badge variant="destructive" className="h-5 px-1.5 text-[9px] font-normal bg-red-600 hover:bg-red-700">
                  <Plus className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                  {player.injuryLevel}{t.injuryDaysShort}
                </Badge>
              )}
              {isBruised && (
                <Badge variant="outline" className="h-5 px-1.5 text-[9px] font-normal text-orange-600 border-orange-200 bg-orange-50 hover:bg-orange-100" title={t.bruisedTitle}>
                  <Plus className="w-2.5 h-2.5 mr-0.5" />
                  0
                </Badge>
              )}
              {hasYellowCard && (
                <div className="w-3 h-4 bg-yellow-400 rounded-xs border border-yellow-600 shadow-xs transform -rotate-6" title={t.yellowCard} />
              )}
              {isSuspended && (
                <div className="w-3 h-4 bg-red-500 rounded-xs border border-red-700 shadow-xs transform -rotate-6" title={t.suspended} />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {/* Primary Stats Grid */}
          <div className="grid grid-cols-4 gap-1 p-2 bg-muted/40 rounded-lg border border-border/50 text-center">
            <SkillDisplay label={t.formShort} value={player.form} icon={<Activity className="w-3 h-3 text-emerald-500" />} />
            <SkillDisplay label={t.staminaShort} value={player.skills.stamina} icon={<Zap className="w-3 h-3 text-amber-500" />} />
            <SkillDisplay label={t.experienceShort} value={player.experience} icon={<Star className="w-3 h-3 text-blue-500" />} />
            <div className="flex flex-col items-center justify-center relative min-w-0">
              <span className="text-[9px] uppercase text-muted-foreground font-normal truncate">{t.ratingLabel}</span>
              <span className={`text-sm sm:text-base font-normal tabular-nums ${getRatingColor(ratingValue)}`}>
                {ratingValue.toFixed(1)}
              </span>
              {player.positionRatings && (
                <div className="absolute -top-1 -right-1 text-[8px] text-blue-500 font-normal" title={t.importedRating}>
                  ★
                </div>
              )}
            </div>
          </div>

          {/* Skills Breakdown */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
             <div className="space-y-1 min-w-0">
                <SkillRow label={t.skill.keeper} value={player.skills.keeper} highlight={primarySkill === 'keeper'} />
                <SkillRow label={t.skill.defending} value={player.skills.defending} highlight={primarySkill === 'defending'} />
                <SkillRow label={t.skill.playmaking} value={player.skills.playmaking} highlight={primarySkill === 'playmaking'} />
                <SkillRow label={t.skill.winger} value={player.skills.winger} highlight={primarySkill === 'winger'} />
             </div>
             <div className="space-y-1 min-w-0">
                <SkillRow label={t.skill.passing} value={player.skills.passing} />
                <SkillRow label={t.skill.scoring} value={player.skills.scoring} highlight={primarySkill === 'scoring'} />
                <SkillRow label={t.skill.setPieces} value={player.skills.setPieces} />
             </div>
          </div>
        </div>
      </div>
      
      {/* Decorative bottom bar */}
      <div className={`h-1 w-full ${selected ? 'bg-primary' : 'bg-muted-foreground/15'}`} />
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
    <div className="flex flex-col items-center justify-center gap-0.5 min-w-0">
      <div className="flex items-center gap-0.5 text-[9px] sm:text-[10px] uppercase text-muted-foreground font-normal truncate">
        {icon}
        <span>{label}</span>
      </div>
      <span className="text-sm sm:text-base font-normal text-foreground tabular-nums">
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
  const percentage = Math.min(100, Math.max(5, (value / 20) * 100));

  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <div className={`relative overflow-hidden flex items-center justify-between px-2 py-0.5 sm:py-1 rounded-md transition-colors min-w-0 ${
            highlight ? 'bg-primary/15 border border-primary/25' : 'bg-muted/40 hover:bg-muted/70'
          }`}>
            {/* Skill Progress Bar */}
            <div 
              className={`absolute top-0 bottom-0 left-0 opacity-15 pointer-events-none transition-all duration-500 ${highlight ? 'bg-primary' : 'bg-foreground'}`}
              style={{ width: `${percentage}%` }}
            />
            <span className={`text-[10px] sm:text-xs truncate min-w-0 flex-1 mr-1 relative z-10 ${
              highlight ? 'font-normal text-primary' : 'text-muted-foreground font-normal'
            }`}>
              {label}
            </span>
            <span className={`text-[10px] sm:text-xs font-normal tabular-nums shrink-0 relative z-10 ${getRatingColor(value)}`}>
              {value.toFixed(1)}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          <span>{label}: <span className="font-normal">{value.toFixed(1)}</span> / 20</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

