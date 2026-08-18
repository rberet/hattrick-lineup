'use client';

import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  recommendSquadTraining,
  playersBenefiting,
  createTrainingBlock,
  inferPlayerRole,
  type SquadTrainingRecommendation,
} from '@/lib/training';
import { getSkillLevelName } from '@/lib/ratings';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { Dumbbell, Info, ListPlus, Trash2, ArrowRight, Users } from 'lucide-react';

const MODE_STYLES: Record<string, string> = {
  focused: 'bg-primary/10 text-primary border-primary/30',
  extended: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
  combined: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
};

const PRIORITY_STYLES: Record<SquadTrainingRecommendation['priority'], string> = {
  high: 'bg-primary/10 text-primary border-primary/30',
  medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
  low: 'bg-muted text-muted-foreground border-border/60',
};

function formatWeeks(weeks: number, short: string): string {
  if (!Number.isFinite(weeks)) return '\u221E';
  if (weeks > 52) return '52+';
  return `${weeks} ${short}`;
}

function SelectHint({ rec }: { rec: SquadTrainingRecommendation }) {
  const t = useI18n();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <div className="rounded-lg border border-border/40 py-2 px-3 bg-background/50">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingTypeLabel}</p>
        <p className="text-sm font-semibold">{t.trainingType[rec.type.key]}</p>
      </div>
      <div className="rounded-lg border border-border/40 py-2 px-3 bg-background/50">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingIntensityLabel}</p>
        <p className="text-sm font-bold font-mono">{rec.intensityPercent}%</p>
      </div>
      <div className="rounded-lg border border-border/40 py-2 px-3 bg-background/50">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.trainingStaminaShareLabel}</p>
        <p className="text-sm font-bold font-mono">{rec.staminaSharePercent}%</p>
      </div>
    </div>
  );
}

export function TrainingAdvisor() {
  const t = useI18n();
  const { players, trainingSchedule, addTrainingBlock, removeTrainingBlock } = useAppStore();

  const recommendations = useMemo(() => recommendSquadTraining(players), [players]);
  const top = recommendations[0];
  const scheduledKeys = useMemo(
    () => new Set(trainingSchedule.map((block) => block.typeKey)),
    [trainingSchedule]
  );
  const benefiting = useMemo(
    () => (top ? playersBenefiting(players, top.type) : []),
    [players, top]
  );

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
      {/* Top recommendation */}
      {top && (
        <Card className="overflow-hidden border-primary/30">
          <div className="h-1 w-full bg-primary" />
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">{t.trainingNowTitle}</h2>
              </div>
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border ${PRIORITY_STYLES[top.priority]}`}>
                {t.trainingPriority[top.priority]}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xl sm:text-2xl font-bold">{t.trainingType[top.type.key]}</span>
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border ${MODE_STYLES[top.type.mode]}`}>
                {t.trainingMode[top.type.mode]}
              </Badge>
              <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground text-[10px] px-1.5 py-0">
                {top.affectedCount} {t.trainingAffected}
              </Badge>
              <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground text-[10px] px-1.5 py-0">
                ~{formatWeeks(top.estimatedWeeks, t.trainingWeeksShort)}
              </Badge>
            </div>

            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" />
              {t.trainingSelectHint}
            </p>
            <SelectHint rec={top} />

            <Button
              size="sm"
              onClick={() => addTrainingBlock(createTrainingBlock(top))}
              disabled={scheduledKeys.has(top.type.key)}
              className="h-8 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50 disabled:opacity-40"
            >
              <ListPlus className="w-3.5 h-3.5 mr-1.5" />
              {t.trainingAddToSchedule}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Ranked alternatives */}
      <Card className="border-border/60">
        <CardContent className="p-4 sm:p-5 space-y-2">
          <h3 className="text-sm font-semibold mb-2">{t.trainingTitle}</h3>
          <div className="space-y-2">
            {recommendations.map((rec) => {
              const inSchedule = scheduledKeys.has(rec.type.key);
              return (
                <div
                  key={rec.type.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/40 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${rec === top ? 'text-primary' : 'text-muted-foreground/40'}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {t.trainingType[rec.type.key]}
                        <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">
                          {t.trainingMode[rec.type.mode]}
                        </span>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {t.trainingIntensityLabel} {rec.intensityPercent}% · {t.trainingStaminaShareLabel}{' '}
                        {rec.staminaSharePercent}% · ~{formatWeeks(rec.estimatedWeeks, t.trainingWeeksShort)} ·{' '}
                        {rec.affectedCount} {t.trainingAffected}
                      </p>
                    </div>
                  </div>
                  {inSchedule ? (
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-[10px] shrink-0">
                      {t.trainingPlanActive}
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => addTrainingBlock(createTrainingBlock(rec))}
                      className="h-7 px-2 text-[10px] text-primary hover:bg-primary/10 shrink-0"
                    >
                      <ListPlus className="w-3 h-3 mr-1" />
                      {t.trainingAddToSchedule}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Who benefits from current top pick */}
      {benefiting.length > 0 && (
        <Card className="border-border/60">
          <CardContent className="p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              {t.trainingWhoBenefits}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {benefiting.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/40 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">
                      {player.firstName} {player.lastName}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {t.trainingRole[inferPlayerRole(player)]}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {getSkillLevelName(player.skills[top!.type.mainSkill], t)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Your schedule */}
      <Card className="border-border/60">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold">{t.trainingYourSchedule}</h3>
          {trainingSchedule.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t.trainingEmptySchedule}</p>
          ) : (
            <div className="space-y-2">
              {trainingSchedule.map((block) => (
                <div
                  key={block.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{t.trainingType[block.typeKey]}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {t.trainingIntensityLabel} {block.intensityPercent}% · {t.trainingStaminaShareLabel}{' '}
                      {block.staminaSharePercent}% · {formatWeeks(block.weeks, t.trainingWeeksShort)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 shrink-0"
                    onClick={() => removeTrainingBlock(block.id)}
                    title={t.trainingRemove}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground/80 flex items-start gap-1.5 border-t border-border/40 pt-3">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {t.trainingModelNote}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}