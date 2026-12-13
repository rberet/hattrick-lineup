'use client';

import { useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import {
  parseYouthCSV,
  evaluateYouthProspect,
  recommendYouthTraining,
  type YouthSkillKey,
  type YouthProspectEvaluation,
} from '@/lib/youth';
import {
  GraduationCap,
  Upload,
  Trash2,
  Sparkles,
  Calendar,
  Star,
  CheckCircle2,
} from 'lucide-react';

const TIER_STYLES: Record<YouthProspectEvaluation['tier'], string> = {
  star: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
  prospect: 'bg-primary/15 text-primary border-primary/35',
  support: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
  release: 'bg-muted text-muted-foreground border-border/60',
};

const SKILL_KEYS: YouthSkillKey[] = [
  'keeper',
  'defending',
  'playmaking',
  'winger',
  'passing',
  'scoring',
  'setPieces',
];

export function YouthAcademy() {
  const t = useI18n();
  const { youthPlayers, setYouthPlayers, clearYouthPlayers } = useAppStore(
    useShallow((s) => ({
      youthPlayers: s.youthPlayers,
      setYouthPlayers: s.setYouthPlayers,
      clearYouthPlayers: s.clearYouthPlayers,
    }))
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const evaluations = useMemo(
    () =>
      youthPlayers
        .map((p) => evaluateYouthProspect(p))
        .sort((a, b) => b.prospectScore - a.prospectScore),
    [youthPlayers]
  );

  const trainingRec = useMemo(
    () => recommendYouthTraining(youthPlayers),
    [youthPlayers]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseYouthCSV(text);
      if (parsed.length === 0) {
        setImportError(t.youthImportError);
      } else {
        setImportError(null);
        setYouthPlayers(parsed);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const skillLabel = (skill: YouthSkillKey): string => {
    const map: Record<YouthSkillKey, string> = {
      keeper: t.skill.keeper,
      defending: t.skill.defending,
      playmaking: t.skill.playmaking,
      winger: t.skill.winger,
      passing: t.skill.passing,
      scoring: t.skill.scoring,
      setPieces: t.skill.setPieces,
    };
    return map[skill];
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header / Upload bar */}
      <Card className="border-border/60">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-normal">
                {t.youthTitle}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t.youthSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              aria-label={t.youthImportCsv}
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              size="sm"
              variant="default"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 text-xs sm:text-sm font-normal"
            >
              <Upload className="w-4 h-4 mr-1.5" aria-hidden="true" />
              {t.youthImportCsv}
            </Button>
            {youthPlayers.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={clearYouthPlayers}
                className="h-9 text-xs sm:text-sm font-normal hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
                {t.clear}
              </Button>
            )}
          </div>
        </CardHeader>
        {importError && (
          <CardContent className="pt-0">
            <p role="alert" className="text-xs text-destructive">{importError}</p>
          </CardContent>
        )}
      </Card>

      {youthPlayers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-normal mb-2">{t.youthEmptyTitle}</h3>
            <p className="text-muted-foreground max-w-md mx-auto text-sm">
              {t.youthEmptyBody}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Recommended Primary + Secondary Training */}
          {trainingRec && (
            <Card className="overflow-hidden border-primary/30">
              <div className="h-1 w-full bg-primary" />
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
                  <h3 className="text-base font-normal">{t.youthTrainingPlan}</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {t.youthPrimaryTraining}
                    </p>
                    <p className="text-lg font-normal text-primary mt-0.5">
                      {skillLabel(trainingRec.primarySkill)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {t.youthSecondaryTraining}
                    </p>
                    <p className="text-lg font-normal text-sky-700 dark:text-sky-300 mt-0.5">
                      {skillLabel(trainingRec.secondarySkill)}
                    </p>
                  </div>
                </div>
                {trainingRec.targetProspects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{t.youthKeyProspects}:</span>
                    {trainingRec.targetProspects.map((p) => (
                      <Badge
                        key={p.id}
                        variant="outline"
                        className="text-[11px] font-normal bg-card"
                      >
                        {p.name} ({p.age}{t.ageSuffix} {p.ageDays} {t.daysShort})
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Ranked Youth Roster */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluations.map((ev) => (
              <Card key={ev.player.id} className="border-border/60 hover:border-border transition-colors">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm sm:text-base font-normal truncate">
                          {ev.player.name}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 border font-normal ${TIER_STYLES[ev.tier]}`}
                        >
                          {t.youthTier[ev.tier]}
                        </Badge>
                        {ev.player.specialty !== 'none' && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-normal">
                            {t.specialty[ev.player.specialty]}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>
                          {ev.player.age}{t.ageSuffix} {ev.player.ageDays} {t.daysShort}
                        </span>
                        {ev.player.lastMatchRating !== undefined && (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3 text-amber-500" aria-hidden="true" />
                            {ev.player.lastMatchRating}
                          </span>
                        )}
                        {ev.canPromoteNow ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            {t.youthReadyToPromote}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            {ev.player.daysToPromotion} {t.daysShort} ({ev.promotionDate})
                          </span>
                        )}
                      </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs font-normal shrink-0">
                      {ev.prospectScore}/100
                    </Badge>
                  </div>

                  {/* Known skills */}
                  <div className="flex flex-wrap gap-1.5">
                    {SKILL_KEYS.map((skill) => {
                      const range = ev.player.skills[skill];
                      if (range.current === null && range.max === null) return null;
                      const isMaxed =
                        range.current !== null && range.max !== null && range.current >= range.max;
                      const isHigh = (range.max ?? range.current ?? 0) >= 6;
                      return (
                        <Badge
                          key={skill}
                          variant="outline"
                          className={`text-[11px] font-mono font-normal ${
                            isHigh
                              ? 'bg-primary/10 text-primary border-primary/30'
                              : isMaxed
                                ? 'bg-muted/60 text-muted-foreground'
                                : 'bg-card'
                          }`}
                        >
                          {skillLabel(skill)}: {range.current ?? '?'}/{range.max ?? '?'}
                        </Badge>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
