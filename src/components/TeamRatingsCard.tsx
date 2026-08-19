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
import { calculateTeamRatings, getSkillLevelName, getRatingColor, type SkillLevelDict } from '@/lib/ratings';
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
  
  const ratings = useMemo(() => {
    if (!lineup) return null;
    return calculateTeamRatings(players, lineup.players);
  }, [players, lineup]);

  if (!lineup || !ratings) {
    return (
      <Card className="border-dashed h-full flex flex-col justify-center">
        <CardContent className="py-8 text-center text-muted-foreground">
          <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">{t.selectLineupRatings}</p>
        </CardContent>
      </Card>
    );
  }

  const totalDefense = ratings.rightDefense + ratings.centralDefense + ratings.leftDefense;
  const totalAttack = ratings.rightAttack + ratings.centralAttack + ratings.leftAttack;
  const overallRating = (totalDefense + ratings.midfield * 3 + totalAttack) / 7;

  return (
    <Card className="overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="bg-muted/30 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg shrink-0">
              <Target className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </div>
            <span>{t.teamRatings}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider hidden sm:inline">{t.overall}</span>
            <Badge variant="outline" className={`text-base sm:text-lg font-semibold border-primary/20 px-2.5 py-0.5 ${getRatingColor(overallRating)}`}>
              {overallRating.toFixed(1)}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-5 px-3.5 sm:px-6">
        {/* Midfield */}
        <motion.div 
          className="text-center p-3.5 sm:p-4 rounded-xl bg-linear-to-br from-emerald-500/10 via-primary/5 to-transparent border border-primary/20 relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-primary/50 to-transparent" />
          <div className="flex items-center justify-center gap-1.5 mb-1 text-primary">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider">{t.midfield}</span>
          </div>
          <p className="text-2xl sm:text-3xl font-semibold text-primary tabular-nums">
            {ratings.midfield.toFixed(1)}
          </p>
          <p className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1 truncate">
            {getSkillLevelName(ratings.midfield, t)}
          </p>
        </motion.div>

        {/* Defense */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Shield className="w-3.5 h-3.5" />
              {t.defense}
            </span>
            <span className="text-blue-600 dark:text-blue-400 font-semibold tabular-nums">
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
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <Swords className="w-3.5 h-3.5" />
              {t.attack}
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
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
        <div className="pt-3 border-t border-dashed grid grid-cols-2 gap-3 text-center">
          <div className="p-2 rounded-lg bg-blue-500/5 border border-blue-500/10">
            <p className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground">{t.totalDefense}</p>
            <p className="text-lg sm:text-xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
              {totalDefense.toFixed(1)}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-rose-500/5 border border-rose-500/10">
            <p className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground">{t.totalAttack}</p>
            <p className="text-lg sm:text-xl font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
              {totalAttack.toFixed(1)}
            </p>
          </div>
        </div>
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
            className={`${styles.bg} ${styles.border} border rounded-xl p-2 sm:p-2.5 text-center relative overflow-hidden group shadow-xs cursor-default min-w-0`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
            whileHover={{ scale: 1.02, y: -1 }}
          >
            <p className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground mb-0.5 tracking-wider truncate">{label}</p>
            <p className={`text-base sm:text-lg font-semibold ${styles.text} tracking-tight tabular-nums`}>{value.toFixed(1)}</p>
            <p className="text-[8px] sm:text-[9px] font-medium text-muted-foreground/90 truncate mt-0.5">
              {levelName}
            </p>
            
            {/* Background Level Progress Bar */}
            <div 
              className={`absolute bottom-0 left-0 h-1 ${styles.bar} opacity-50 rounded-full transition-all duration-500`}
              style={{ width: `${Math.min(100, (value / 20) * 100)}%` }} 
            />
          </motion.div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs font-medium">
          <span>{label}: <span className="font-semibold">{value.toFixed(1)}</span> ({levelName})</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

