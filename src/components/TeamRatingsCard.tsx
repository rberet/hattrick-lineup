'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppStore } from '@/lib/store';
import { calculateTeamRatings, calculateEffectiveTeamRatings, getSkillLevelName, getRatingColor, type SkillLevelDict } from '@/lib/ratings';
import { calculateIndirectSetPieces, calculateTeamExperience } from '@/lib/set-pieces';
import { Shield, Swords, Target, TrendingUp, Users } from 'lucide-react';
import { motion } from 'framer-motion';

import { useI18n } from '@/lib/i18n';

interface TeamRatingsCardProps {
  lineupId?: string;
}

export function TeamRatingsCard({ lineupId }: TeamRatingsCardProps) {
  const { players, lineups } = useAppStore();
  const t = useI18n();
  
  const lineup = lineupId ? lineups.find((l) => l.id === lineupId) : null;
  
  const baseRatings = useMemo(() => {
    if (!lineup) return null;
    return calculateTeamRatings(players, lineup.players);
  }, [players, lineup]);

  const { ratings, modifiers } = useMemo(() => {
    if (!baseRatings || !lineup) return { ratings: baseRatings, modifiers: null };
    return calculateEffectiveTeamRatings(baseRatings, lineup.tacticType, lineup.playStyle);
  }, [baseRatings, lineup]);

  const isp = useMemo(() => {
    if (!lineup) return { attack: 0, defense: 0 };
    return calculateIndirectSetPieces(players, lineup.players, lineup.setPiecesTaker);
  }, [players, lineup]);

  const teamExperience = useMemo(() => {
    if (!lineup) return 0;
    const onFieldIds = new Set(lineup.players.map((lp) => lp.playerId));
    const onField = players.filter((p) => onFieldIds.has(p.id) && p.injuryLevel <= 0 && p.cards < 2);
    const captain = lineup.captain ? onField.find((p) => p.id === lineup.captain) : undefined;
    return calculateTeamExperience(onField, captain);
  }, [players, lineup]);

  if (!lineup || !ratings) {
    return (
      <Card className="border-dashed h-full flex flex-col justify-center">
        <CardContent className="py-8 text-center text-muted-foreground font-normal">
          <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm font-normal">{t.selectLineupRatings}</p>
        </CardContent>
      </Card>
    );
  }

  const totalDefense = ratings.rightDefense + ratings.centralDefense + ratings.leftDefense;
  const totalAttack = ratings.rightAttack + ratings.centralAttack + ratings.leftAttack;
  // Weighted average across 9 effective units (3 defense + 3x midfield + 3 attack)
  const overallRating = (totalDefense + ratings.midfield * 3 + totalAttack) / 9;
  const hatStats = Math.round((totalDefense + ratings.midfield * 3 + totalAttack) * 4);

  return (
    <Card className="overflow-hidden border-border/60 shadow-xs hover:shadow-sm transition-shadow">
      <CardHeader className="bg-muted/30 pb-3 pt-3.5 px-4 sm:px-6">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2 font-normal">
            <div className="p-1.5 bg-primary/10 rounded-lg shrink-0 text-primary">
              <Target className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </div>
            <span>{t.teamRatings}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase text-muted-foreground font-normal tracking-wider hidden sm:inline">{t.overall}</span>
            <Badge variant="outline" className={`text-base sm:text-lg font-normal border-primary/20 px-2.5 py-0.5 ${getRatingColor(overallRating)} font-mono`}>
              {overallRating.toFixed(1)}
            </Badge>
          </div>
        </div>
        {modifiers && modifiers.notes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1.5">
            {modifiers.notes.map((note) => (
              <span key={note} className="text-[10px] text-muted-foreground font-normal px-2 py-0.5 rounded-md bg-muted/60 border border-border/40">
                {note}
              </span>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4 pt-4 px-3.5 sm:px-6">
        {/* Midfield */}
        <motion.div 
          className="text-center p-3 sm:p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/10 via-primary/5 to-transparent border border-primary/20 relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="flex items-center justify-center gap-1.5 mb-1 text-primary">
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="text-xs sm:text-sm font-normal uppercase tracking-wider">{t.midfield}</span>
          </div>
          <p className="text-2xl sm:text-3xl font-normal text-primary tabular-nums">
            {ratings.midfield.toFixed(1)}
          </p>
          <p className="text-[10px] sm:text-xs font-normal text-muted-foreground uppercase tracking-wider mt-0.5 truncate">
            {getSkillLevelName(ratings.midfield, t)}
          </p>
        </motion.div>

        {/* Defense */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-normal text-muted-foreground uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Shield className="w-3.5 h-3.5" />
              {t.defense}
            </span>
            <span className="text-blue-600 dark:text-blue-400 font-normal tabular-nums font-mono">
              {totalDefense.toFixed(1)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            <RatingBox label={t.left} value={ratings.leftDefense} color="blue" delay={0.2} t={t} />
            <RatingBox label={t.center} value={ratings.centralDefense} color="blue" delay={0.3} t={t} />
            <RatingBox label={t.right} value={ratings.rightDefense} color="blue" delay={0.4} t={t} />
          </div>
        </div>

        {/* Attack */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-normal text-muted-foreground uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <Swords className="w-3.5 h-3.5" />
              {t.attack}
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-normal tabular-nums font-mono">
              {totalAttack.toFixed(1)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            <RatingBox label={t.left} value={ratings.leftAttack} color="red" delay={0.5} t={t} />
            <RatingBox label={t.center} value={ratings.centralAttack} color="red" delay={0.6} t={t} />
            <RatingBox label={t.right} value={ratings.rightAttack} color="red" delay={0.7} t={t} />
          </div>
        </div>

        {/* Summary */}
        <div className="pt-2.5 border-t border-dashed grid grid-cols-2 gap-2.5 text-center">
          <div className="p-2 rounded-lg bg-blue-500/5 border border-blue-500/10">
            <p className="text-[9px] sm:text-[10px] uppercase font-normal text-muted-foreground">{t.totalDefense}</p>
            <p className="text-base sm:text-lg font-normal text-blue-600 dark:text-blue-400 tabular-nums font-mono">
              {totalDefense.toFixed(1)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-rose-500/5 border border-rose-500/10">
            <p className="text-[9px] sm:text-[10px] uppercase font-normal text-muted-foreground">{t.totalAttack}</p>
            <p className="text-base sm:text-lg font-normal text-rose-600 dark:text-rose-400 tabular-nums font-mono">
              {totalAttack.toFixed(1)}
            </p>
          </div>
        </div>

        {/* HatStats, Team Experience & Indirect Set Pieces */}
        <div className="pt-2 border-t border-dashed grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-muted/40 border border-border/50">
            <p className="text-[9px] uppercase font-normal text-muted-foreground">HatStats</p>
            <p className="text-sm font-normal text-foreground tabular-nums font-mono">{hatStats}</p>
          </div>
          <div className="p-2 rounded-lg bg-muted/40 border border-border/50">
            <p className="text-[9px] uppercase font-normal text-muted-foreground">{t.ispAttack}</p>
            <p className="text-sm font-normal text-rose-600 dark:text-rose-400 tabular-nums font-mono">
              {isp.attack.toFixed(1)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-muted/40 border border-border/50">
            <p className="text-[9px] uppercase font-normal text-muted-foreground">{t.ispDefense}</p>
            <p className="text-sm font-normal text-blue-600 dark:text-blue-400 tabular-nums font-mono">
              {isp.defense.toFixed(1)}
            </p>
          </div>
        </div>
        {teamExperience > 0 && (
          <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-muted/30 border border-border/40 text-muted-foreground">
            <span>{t.teamExperience}</span>
            <span className="font-mono text-foreground">{teamExperience.toFixed(2)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RatingBox({
  label,
  value,
  color,
  delay = 0,
  t,
}: {
  label: string;
  value: number;
  color: 'blue' | 'red';
  delay?: number;
  t?: SkillLevelDict;
}) {
  const styles = color === 'blue' 
    ? { bg: 'bg-blue-500/10 dark:bg-blue-500/15', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/20', bar: 'bg-blue-500' }
    : { bg: 'bg-rose-500/10 dark:bg-rose-500/15', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/20', bar: 'bg-rose-500' };

  const levelName = getSkillLevelName(value, t);

  return (
    <TooltipProvider>
      <Tooltip delayDuration={150}>
        <TooltipTrigger asChild>
          <motion.div 
            className={`${styles.bg} ${styles.border} border rounded-xl p-2 sm:p-2.5 text-center relative overflow-hidden group shadow-2xs cursor-default min-w-0 font-normal`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
            whileHover={{ scale: 1.02, y: -1 }}
          >
            <p className="text-[9px] sm:text-[10px] uppercase font-normal text-muted-foreground mb-0.5 tracking-wider truncate">{label}</p>
            <p className={`text-base sm:text-lg font-normal ${styles.text} tracking-tight tabular-nums font-mono`}>{value.toFixed(1)}</p>
            <p className="text-[8px] sm:text-[9px] font-normal text-muted-foreground/90 truncate mt-0.5">
              {levelName}
            </p>
            
            {/* Background Level Progress Bar */}
            <div 
              className={`absolute bottom-0 left-0 h-1 ${styles.bar} opacity-40 rounded-full transition-all duration-500`}
              style={{ width: `${Math.min(100, (value / 20) * 100)}%` }} 
            />
          </motion.div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs font-normal">
          <span>{label}: <span className="font-normal font-mono">{value.toFixed(1)}</span> ({levelName})</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
