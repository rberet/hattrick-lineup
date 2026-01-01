'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { calculateTeamRatings, getSkillLevelName, getRatingColor } from '@/lib/ratings';
import { Shield, Swords, Target, TrendingUp, Users } from 'lucide-react';
import { motion } from 'framer-motion';

interface TeamRatingsCardProps {
  lineupId?: string;
}

export function TeamRatingsCard({ lineupId }: TeamRatingsCardProps) {
  const { players, lineups } = useAppStore();
  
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
          <p>Select a lineup to see ratings</p>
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
          <CardTitle className="text-lg flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Target className="w-5 h-5 text-primary" />
            </div>
            Team Ratings
          </CardTitle>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">Overall</span>
            <Badge variant="outline" className={`text-lg font-bold border-primary/20 ${getRatingColor(overallRating / 2)}`}>
              {overallRating.toFixed(1)}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        {/* Midfield */}
        <motion.div 
          className="text-center p-4 rounded-xl bg-linear-to-br from-primary/10 to-primary/5 border border-primary/20 relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-primary/50 to-transparent" />
          <div className="flex items-center justify-center gap-2 mb-1 text-primary">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-wider">Midfield</span>
          </div>
          <p className="text-3xl font-black text-primary">
            {ratings.midfield.toFixed(1)}
          </p>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mt-1">
            {getSkillLevelName(ratings.midfield / 4)}
          </p>
        </motion.div>

        {/* Defense */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
            <Shield className="w-4 h-4 text-blue-500" />
            Defense
          </div>
          <div className="grid grid-cols-3 gap-2">
            <RatingBox label="Left" value={ratings.leftDefense} color="blue" delay={0.2} />
            <RatingBox label="Central" value={ratings.centralDefense} color="blue" delay={0.3} />
            <RatingBox label="Right" value={ratings.rightDefense} color="blue" delay={0.4} />
          </div>
        </div>

        {/* Attack */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
            <Swords className="w-4 h-4 text-red-500" />
            Attack
          </div>
          <div className="grid grid-cols-3 gap-2">
            <RatingBox label="Left" value={ratings.leftAttack} color="red" delay={0.5} />
            <RatingBox label="Central" value={ratings.centralAttack} color="red" delay={0.6} />
            <RatingBox label="Right" value={ratings.rightAttack} color="red" delay={0.7} />
          </div>
        </div>

        {/* Summary */}
        <div className="pt-4 border-t border-dashed grid grid-cols-2 gap-4 text-center">
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Defense</p>
            <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
              {totalDefense.toFixed(1)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Attack</p>
            <p className="text-xl font-bold text-red-600 dark:text-red-400">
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
}: {
  label: string;
  value: number;
  color: 'blue' | 'red';
  delay?: number;
}) {
  const styles = color === 'blue' 
    ? { bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/20' }
    : { bg: 'bg-red-500/10', text: 'text-red-600 dark:text-red-400', border: 'border-red-500/20' };

  return (
    <motion.div 
      className={`${styles.bg} ${styles.border} border rounded-xl p-2 text-center relative overflow-hidden group`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ scale: 1.05 }}
    >
      <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">{label}</p>
      <p className={`text-lg font-black ${styles.text}`}>{value.toFixed(1)}</p>
      
      {/* Background Level Indicator */}
      <div 
        className="absolute bottom-0 left-0 h-1 bg-current opacity-20 w-full"
        style={{ width: `${Math.min(100, (value / 20) * 100)}%` }} 
      />
    </motion.div>
  );
}
