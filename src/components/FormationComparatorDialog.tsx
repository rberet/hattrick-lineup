'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore, retainValidLineupReferences } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { FORMATIONS } from '@/lib/formations';
import {
  rankFormationsForPlayers,
  calculateTeamRatings,
  calculateEffectiveTeamRatings,
  calculateHatStats,
  calculateLoddarStats,
  calculateTacticLevel,
} from '@/lib/ratings';
import { Columns3, Check, Trophy, Sparkles, Shield, Swords } from 'lucide-react';
import { motion } from 'framer-motion';

interface FormationComparatorDialogProps {
  lineupId: string;
}

export function FormationComparatorDialog({ lineupId }: FormationComparatorDialogProps) {
  const t = useI18n();
  const [open, setOpen] = useState(false);
  const { players, lineups, updateLineup, matchWeather, matchContext } = useAppStore();

  const lineup = lineups.find((l) => l.id === lineupId);

  const availableCount = useMemo(
    () => players.filter((p) => p.injuryLevel <= 0 && p.cards < 2).length,
    [players]
  );

  const ranked = useMemo(() => {
    if (!lineup || availableCount < 11) return [];

    const results = rankFormationsForPlayers(players, FORMATIONS, {
      tacticType: lineup.tacticType,
      playStyle: lineup.playStyle,
      weather: matchWeather,
    });

    return results.map((rec) => {
      const baseRatings = calculateTeamRatings(players, rec.lineup, matchWeather);
      const { ratings: effectiveRatings } = calculateEffectiveTeamRatings(
        baseRatings,
        lineup.tacticType,
        lineup.playStyle,
        matchContext
      );
      const totalDef = effectiveRatings.leftDefense + effectiveRatings.centralDefense + effectiveRatings.rightDefense;
      const totalAtt = effectiveRatings.leftAttack + effectiveRatings.centralAttack + effectiveRatings.rightAttack;
      const overall = (totalDef + effectiveRatings.midfield * 3 + totalAtt) / 9;
      const hatStats = calculateHatStats(effectiveRatings);
      const tacticLevel = calculateTacticLevel(players, rec.lineup, lineup.tacticType, matchWeather);
      const loddarStats = calculateLoddarStats(effectiveRatings, lineup.tacticType, tacticLevel);

      return {
        ...rec,
        ratings: effectiveRatings,
        overall,
        hatStats,
        loddarStats,
      };
    });
  }, [players, lineup, availableCount, matchWeather, matchContext]);

  if (!lineup) return null;

  const handleApply = (formationId: string, assignedPlayers: typeof ranked[0]['lineup']) => {
    const squadPlayerIds = new Set(players.map((p) => p.id));
    updateLineup(
      lineupId,
      retainValidLineupReferences(
        { ...lineup, formation: formationId, players: assignedPlayers },
        squadPlayerIds
      )
    );
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={availableCount < 11}
          className="h-9 px-2.5 text-xs sm:text-sm font-normal border-border/80 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-all"
        >
          <Columns3 className="w-3.5 h-3.5 mr-1.5 text-primary" aria-hidden="true" />
          <span>{t.compareFormations}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-4 sm:p-6 overflow-hidden">
        <DialogHeader className="pb-3 border-b border-border/50">
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-normal">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Trophy className="w-4 h-4" />
            </div>
            <span>{t.compareFormationsTitle}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground font-normal">
            {t.compareFormationsDesc}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
          {ranked.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t.noPlayersForComparison}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ranked.map((rec, index) => {
                const isCurrent = lineup.formation === rec.formation.id;
                const isTop = index === 0;

                return (
                  <motion.div
                    key={rec.formation.id}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : isTop
                        ? 'border-amber-500/40 bg-card shadow-xs'
                        : 'border-border/60 bg-card/60 hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-normal tracking-tight">
                          {rec.formation.name}
                        </span>
                        {isTop && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 font-normal">
                            <Sparkles className="w-2.5 h-2.5 mr-1" />
                            {t.bestFit}
                          </Badge>
                        )}
                        {isCurrent && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/30 font-normal">
                            {t.action}
                          </Badge>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground font-normal mr-1">{t.formationOverall}:</span>
                        <span className="text-sm font-normal font-mono text-primary tabular-nums">
                          {rec.overall.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    {/* Sector ratings grid */}
                    <div className="grid grid-cols-3 gap-1.5 mb-3 text-center">
                      <div className="p-1.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                        <span className="text-[9px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-normal block">
                          {t.midfield}
                        </span>
                        <span className="text-xs font-normal font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {rec.ratings.midfield.toFixed(1)}
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-blue-500/5 border border-blue-500/15">
                        <span className="text-[9px] uppercase tracking-wider text-blue-700 dark:text-blue-400 font-normal block flex items-center justify-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" />
                          {t.defense}
                        </span>
                        <span className="text-xs font-normal font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                          {(rec.ratings.leftDefense + rec.ratings.centralDefense + rec.ratings.rightDefense).toFixed(1)}
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-rose-500/5 border border-rose-500/15">
                        <span className="text-[9px] uppercase tracking-wider text-rose-700 dark:text-rose-400 font-normal block flex items-center justify-center gap-0.5">
                          <Swords className="w-2.5 h-2.5" />
                          {t.attack}
                        </span>
                        <span className="text-xs font-normal font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                          {(rec.ratings.leftAttack + rec.ratings.centralAttack + rec.ratings.rightAttack).toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground font-normal">
                        <span>
                          {t.averageFit}: <span className="font-mono text-foreground">{rec.averageScore.toFixed(1)}</span>
                        </span>
                        <span className="text-border">·</span>
                        <span>
                          Hat: <span className="font-mono text-foreground">{rec.hatStats}</span>
                        </span>
                        <span className="text-border">·</span>
                        <span>
                          Loddar: <span className="font-mono text-foreground">{rec.loddarStats.toFixed(1)}</span>
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant={isCurrent ? 'ghost' : 'outline'}
                        disabled={isCurrent}
                        onClick={() => handleApply(rec.formation.id, rec.lineup)}
                        className="h-7.5 px-2.5 text-xs font-normal border-primary/30 hover:bg-primary hover:text-white transition-all"
                      >
                        {isCurrent ? (
                          <span className="flex items-center gap-1 text-primary">
                            <Check className="w-3.5 h-3.5" />
                            {rec.formation.name}
                          </span>
                        ) : (
                          t.applyFormation
                        )}
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
