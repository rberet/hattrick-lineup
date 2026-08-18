'use client';

import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getSquadRecommendations,
  generateTrainingPlan,
  type TrainingPlan,
  type TrainingRecommendation,
} from '@/lib/training';
import { getSkillLevelName } from '@/lib/ratings';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { Dumbbell, CalendarDays, Info, AlertTriangle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const PRIORITY_STYLES: Record<
  TrainingRecommendation['priority'],
  { badge: string; bar: string }
> = {
  high: {
    badge: 'bg-primary/10 text-primary border-primary/30',
    bar: 'bg-primary',
  },
  medium: {
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    bar: 'bg-amber-500',
  },
  low: {
    badge: 'bg-muted text-muted-foreground border-border/60',
    bar: 'bg-muted-foreground/40',
  },
};

function formatWeeks(weeks: number, short: string): string {
  if (!Number.isFinite(weeks)) return '\u221E';
  if (weeks > 52) return '52+';
  return `${weeks} ${short}`;
}

function RecommendationCard({
  rec,
  plan,
  onGenerate,
  onDismiss,
}: {
  rec: TrainingRecommendation;
  plan: TrainingPlan | undefined;
  onGenerate: (rec: TrainingRecommendation) => void;
  onDismiss: (id: string) => void;
}) {
  const t = useI18n();
  const priority = PRIORITY_STYLES[rec.priority];

  return (
    <Card className="overflow-hidden border-border/60 hover:border-border transition-colors">
      <div className={`h-1 w-full ${priority.bar}`} />
      <CardContent className="p-4 sm:p-5 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-sm sm:text-base truncate">{rec.playerName}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground text-[10px] px-1.5 py-0">
                {t.trainingRole[rec.role]}
              </Badge>
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border ${priority.badge}`}>
                {t.trainingPriority[rec.priority]}
              </Badge>
            </div>
          </div>
          <Dumbbell className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        </div>

        {/* Skill focus */}
        <div className="rounded-lg bg-muted/50 border border-border/40 px-3 py-2.5 flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-foreground/80">
            {t.trainingType[rec.recommendedSkill]}
          </span>
          <span className="text-xs text-muted-foreground">
            {getSkillLevelName(rec.currentLevel, t)}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold text-primary">
            {getSkillLevelName(rec.targetLevel, t)}
          </span>
        </div>

        {/* Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="rounded-lg border border-border/40 py-1.5 px-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingIntensity}</p>
            <p className="text-sm font-bold font-mono">{rec.recommendedIntensity * 10}%</p>
          </div>
          <div className="rounded-lg border border-border/40 py-1.5 px-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingCurrent}</p>
            <p className="text-sm font-bold font-mono">
              {rec.sessionsPerWeek}&times; {t.trainingSessionsPerWeek}
            </p>
          </div>
          <div className="rounded-lg border border-border/40 py-1.5 px-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingEstWeeks}</p>
            <p className="text-sm font-bold font-mono">{formatWeeks(rec.estimatedWeeksToTarget, t.trainingWeeksShort)}</p>
          </div>
          <div className="rounded-lg border border-border/40 py-1.5 px-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingExpectedGain}</p>
            <p className="text-sm font-bold font-mono">+{rec.expectedWeeklyGain.toFixed(2)}{t.trainingPerWeek}</p>
          </div>
        </div>

        {/* Plan */}
        {plan ? (
          <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                {t.trainingPlanActive}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[10px] text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                onClick={() => onDismiss(plan.id)}
              >
                {t.trainingDismissPlan}
              </Button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-muted-foreground">{t.trainingWeeklyRoutine}:</span>
              {plan.sessions.map((session, index) => (
                <Badge
                  key={`${session.day}-${index}`}
                  variant="outline"
                  className="bg-card text-[10px] font-mono px-1.5 py-0 border-border/60"
                >
                  {t.weekdaysShort[WEEKDAY_KEYS[session.day]]} &middot; {session.intensity * 10}%
                </Badge>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground">
              {t.trainingRepeatsFor} {formatWeeks(plan.weeks, t.trainingWeeksShort)} {t.trainingWeeksLong}
            </p>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onGenerate(rec)}
            className="w-full h-8 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50"
          >
            <Dumbbell className="w-3.5 h-3.5 mr-1.5" />
            {t.trainingGeneratePlan}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function TrainingAdvisor() {
  const t = useI18n();
  const { players, trainingPlans, addTrainingPlan, removeTrainingPlan } = useAppStore();

  const recommendations = useMemo(() => getSquadRecommendations(players), [players]);

  const plansByKey = useMemo(() => {
    const map = new Map<string, TrainingPlan>();
    for (const plan of trainingPlans) {
      map.set(`${plan.playerId}:${plan.skill}`, plan);
    }
    return map;
  }, [trainingPlans]);

  const highCount = recommendations.filter((rec) => rec.priority === 'high').length;
  const mediumCount = recommendations.filter((rec) => rec.priority === 'medium').length;
  const lowCount = recommendations.filter((rec) => rec.priority === 'low').length;
  const skippedCount = players.length - recommendations.length;

  if (players.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <Dumbbell className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">{t.trainingNoPlayersTitle}</h3>
          <p className="text-muted-foreground max-w-sm mx-auto text-sm">{t.trainingNoPlayersBody}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary */}
      <Card className="border-border/60">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Dumbbell className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">{t.trainingTitle}</h2>
          </div>
          <p className="text-sm text-muted-foreground">{t.trainingSubtitle}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary/10 text-primary border-primary/30">
              {highCount} {t.trainingSummaryHigh}
            </Badge>
            <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
              {mediumCount} {t.trainingSummaryMedium}
            </Badge>
            <Badge variant="outline" className="bg-muted text-muted-foreground border-border/60">
              {lowCount} {t.trainingSummaryLow}
            </Badge>
            {skippedCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
                {skippedCount} {t.trainingSkipped}
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground/80 flex items-start gap-1.5 border-t border-border/40 pt-3">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {t.trainingModelNote}
          </p>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4"
      >
        {recommendations.map((rec) => (
          <RecommendationCard
            key={`${rec.playerId}:${rec.recommendedSkill}`}
            rec={rec}
            plan={plansByKey.get(`${rec.playerId}:${rec.recommendedSkill}`)}
            onGenerate={(r) => addTrainingPlan(generateTrainingPlan(r))}
            onDismiss={(id) => removeTrainingPlan(id)}
          />
        ))}
      </motion.div>
    </div>
  );
}