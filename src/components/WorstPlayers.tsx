'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Trash2, UserMinus, Users } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import { assessReleaseCandidates, ReleaseAssessment, ReleaseRecommendation, DEFAULT_REASON_STRINGS } from '@/lib/squad-analysis';
import { bsReasons } from '@/lib/i18n/bs';
import { deReasons } from '@/lib/i18n/de';
import { frReasons } from '@/lib/i18n/fr';
import { esReasons } from '@/lib/i18n/es';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

type CandidateFilter = 'candidates' | 'release' | 'all';

function recommendationBadge(recommendation: ReleaseRecommendation) {
  if (recommendation === 'release') return 'destructive' as const;
  if (recommendation === 'review') return 'secondary' as const;
  return 'outline' as const;
}

function scoreBarColor(recommendation: ReleaseRecommendation): string {
  if (recommendation === 'release') return 'bg-destructive';
  if (recommendation === 'review') return 'bg-amber-500';
  return 'bg-emerald-500';
}

export function WorstPlayers() {
  const { players, lineups, removePlayer } =
    useAppStore(useShallow((s) => ({ players: s.players, lineups: s.lineups, removePlayer: s.removePlayer })));
  const t = useI18n();
  const [filter, setFilter] = useState<CandidateFilter>('candidates');
  const [releasedName, setReleasedName] = useState<string | null>(null);

  const recommendationLabels: Record<ReleaseRecommendation, string> = {
    release: t.release,
    review: t.review,
    keep: t.keep,
  };

  const locale = useAppStore((s) => s.locale);
  const reasonStrings = locale === 'bs' ? bsReasons : locale === 'de' ? deReasons : locale === 'fr' ? frReasons : locale === 'es' ? esReasons : DEFAULT_REASON_STRINGS;
  const assessments = useMemo(
    () => assessReleaseCandidates(players, reasonStrings),
    [players, reasonStrings]
  );
  const releaseCount = assessments.filter((item) => item.recommendation === 'release').length;
  const reviewCount = assessments.filter((item) => item.recommendation === 'review').length;
  const filtered = assessments.filter((item) => {
    if (filter === 'release') return item.recommendation === 'release';
    if (filter === 'candidates') return item.recommendation !== 'keep';
    return true;
  });

  const lineupUsage = useMemo(() => {
    const usage = new Map<string, number>();
    for (const lineup of lineups) {
      for (const lineupPlayer of lineup.players) {
        usage.set(lineupPlayer.playerId, (usage.get(lineupPlayer.playerId) ?? 0) + 1);
      }
    }
    return usage;
  }, [lineups]);

  const handleRelease = (assessment: ReleaseAssessment) => {
    const name = `${assessment.player.firstName} ${assessment.player.lastName}`;
    removePlayer(assessment.player.id);
    setReleasedName(name);
  };

  if (players.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <Users className="mx-auto mb-4 size-10 text-muted-foreground" />
          <h2 className="text-xl font-normal">{t.noPlayersAuditTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.noPlayersAuditBody}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <section aria-labelledby="worst-players-title" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-4 sm:size-5" />
            <span className="text-xs font-normal uppercase tracking-wider">{t.rosterAnalysis}</span>
          </div>
          <h2 id="worst-players-title" className="text-xl sm:text-2xl font-normal tracking-tight">{t.releaseCandidates}</h2>
          <p className="mt-1 max-w-3xl text-xs sm:text-sm text-muted-foreground">
            {t.retentionScoreDesc}
          </p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label={t.filterRecommendations}>
          <Button variant={filter === 'candidates' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('candidates')} aria-pressed={filter === 'candidates'} className="h-8 sm:h-9 text-xs sm:text-sm font-normal">
            {t.candidates} ({releaseCount + reviewCount})
          </Button>
          <Button variant={filter === 'release' ? 'destructive' : 'outline'} size="sm" onClick={() => setFilter('release')} aria-pressed={filter === 'release'} className="h-8 sm:h-9 text-xs sm:text-sm font-normal">
            {t.forRelease} ({releaseCount})
          </Button>
          <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')} aria-pressed={filter === 'all'} className="h-8 sm:h-9 text-xs sm:text-sm font-normal">
            {t.all} ({players.length})
          </Button>
        </div>
      </div>

      {releasedName && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4 shrink-0" />
          {releasedName} {t.removedFromRoster}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label={t.forRelease} value={releaseCount} icon={<UserMinus className="size-4" />} tone="danger" />
        <SummaryCard label={t.forReview} value={reviewCount} icon={<AlertTriangle className="size-4" />} tone="warning" />
        <SummaryCard label={t.totalPlayers} value={players.length} icon={<Users className="size-4" />} tone="neutral" />
      </div>

      <div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3.5 text-xs sm:text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          {t.scoreFormulaNote}
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {t.noPlayersInFilter}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((assessment) => (
              <CandidateCard
                key={assessment.player.id}
                assessment={assessment}
                lineupCount={lineupUsage.get(assessment.player.id) ?? 0}
                onRelease={handleRelease}
                labels={recommendationLabels}
              />
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-xs sm:text-sm">
                <thead className="border-b bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground font-normal">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-normal">{t.player}</th>
                    <th scope="col" className="px-4 py-3 font-normal min-w-40">{t.retentionScore}</th>
                    <th scope="col" className="px-4 py-3 font-normal">{t.bestRole}</th>
                    <th scope="col" className="px-4 py-3 font-normal">{t.keyReasons}</th>
                    <th scope="col" className="px-4 py-3 text-right font-normal">{t.action}</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-border/50">
                  {filtered.map((assessment) => (
                    <CandidateRow
                      key={assessment.player.id}
                      assessment={assessment}
                      lineupCount={lineupUsage.get(assessment.player.id) ?? 0}
                      onRelease={handleRelease}
                      labels={recommendationLabels}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function SummaryCard({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: 'danger' | 'warning' | 'neutral' }) {
  const toneClass = tone === 'danger' ? 'text-destructive bg-destructive/10' : tone === 'warning' ? 'text-amber-700 bg-amber-500/10 dark:text-amber-300' : 'text-primary bg-primary/10';
  return (
    <Card className="gap-0 py-3.5 shadow-xs">
      <CardContent className="flex items-center justify-between px-4">
        <div>
          <p className="text-xs font-normal text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="mt-1 text-2xl font-normal tabular-nums">{value}</p>
        </div>
        <div className={`rounded-xl p-2.5 ${toneClass}`}>{icon}</div>
      </CardContent>
    </Card>
  );
}

function ScoreDisplay({ assessment, labels }: { assessment: ReleaseAssessment; labels: Record<ReleaseRecommendation, string> }) {
  const t = useI18n();
  const width = Math.max(4, assessment.retentionScore);
  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-normal text-sm sm:text-base tabular-nums">{assessment.retentionScore.toFixed(1)}</span>
        <Badge variant={recommendationBadge(assessment.recommendation)} className="text-[9px] sm:text-[10px] px-1.5 py-0.5 uppercase font-normal">
          {labels[assessment.recommendation]}
        </Badge>
      </div>
      <div
        role="progressbar"
        aria-label={`${t.retentionScore} ${assessment.retentionScore} / 100`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={assessment.retentionScore}
        className="h-2 overflow-hidden rounded-full bg-muted/60"
      >
        <div className={`h-full rounded-full transition-all duration-500 ${scoreBarColor(assessment.recommendation)}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function CandidateRow({ assessment, lineupCount, onRelease, labels }: CandidateProps & { labels: Record<ReleaseRecommendation, string> }) {
  const t = useI18n();
  const { player } = assessment;
  return (
    <tr className="transition-colors hover:bg-muted/30">
      <td className="px-4 py-3.5 whitespace-nowrap">
        <div className="font-normal text-sm">#{assessment.rank} {player.firstName} {player.lastName}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{player.age} {t.ageShort} · {t.formLabel} {player.form} · TSI <span className="font-mono tabular-nums">{player.tsi.toLocaleString()}</span></div>
      </td>
      <td className="px-4 py-3.5"><ScoreDisplay assessment={assessment} labels={labels} /></td>
      <td className="px-4 py-3.5 whitespace-nowrap">
        <div className="font-normal text-xs sm:text-sm">{t.positionShort[assessment.bestPosition]} · <span className="text-primary font-normal tabular-nums">{assessment.bestRating.toFixed(1)}</span></div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">{t.top3Average}: <span className="tabular-nums font-normal">{assessment.versatilityRating.toFixed(1)}</span></div>
      </td>
      <td className="max-w-xs px-4 py-3.5">
        <div className="flex flex-wrap gap-1">
          {assessment.reasons.slice(0, 3).map((reason) => (
            <Badge key={reason} variant="outline" className="font-normal text-[9px] sm:text-[10px] py-0 px-1.5 bg-background">
              {reason}
            </Badge>
          ))}
          {lineupCount > 0 && (
            <Badge variant="secondary" className="text-[9px] sm:text-[10px] py-0 px-1.5 font-normal">
              {t.inLineups} {lineupCount} {t.lineupsSuffix}
            </Badge>
          )}
        </div>
      </td>
      <td className="px-4 py-3.5 text-right whitespace-nowrap"><ReleaseAction assessment={assessment} lineupCount={lineupCount} onRelease={onRelease} labels={labels} /></td>
    </tr>
  );
}

function CandidateCard({ assessment, lineupCount, onRelease, labels }: CandidateProps & { labels: Record<ReleaseRecommendation, string> }) {
  const t = useI18n();
  const { player } = assessment;
  return (
    <Card className="gap-3 py-3.5 shadow-xs border-border/70">
      <CardHeader className="px-4 pb-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base font-normal truncate">#{assessment.rank} {player.firstName} {player.lastName}</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">{player.age} {t.ageShort} · {t.formLabel} {player.form} · TSI <span className="font-mono tabular-nums">{player.tsi.toLocaleString()}</span></p>
          </div>
          <Badge variant={recommendationBadge(assessment.recommendation)} className="shrink-0 text-[10px] uppercase font-normal">
            {labels[assessment.recommendation]}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <ScoreDisplay assessment={assessment} labels={labels} />
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
          <div><span className="block text-[9px] text-muted-foreground uppercase font-normal">{t.bestRole}</span><span className="text-foreground font-normal">{t.positionShort[assessment.bestPosition]} · {assessment.bestRating.toFixed(1)}</span></div>
          <div><span className="block text-[9px] text-muted-foreground uppercase font-normal">{t.salary}</span><span className="text-foreground font-mono font-normal">{player.salary.toLocaleString()} €</span></div>
        </div>
        <div className="flex flex-wrap gap-1">
          {assessment.reasons.map((reason) => (
            <Badge key={reason} variant="outline" className="whitespace-normal text-left font-normal text-[10px] py-0.5 px-1.5 bg-background">
              {reason}
            </Badge>
          ))}
          {lineupCount > 0 && (
            <Badge variant="secondary" className="text-[10px] py-0.5 px-1.5 font-normal">
              {t.inLineups} {lineupCount} {t.lineupsSuffix}
            </Badge>
          )}
        </div>
        <ReleaseAction assessment={assessment} lineupCount={lineupCount} onRelease={onRelease} labels={labels} fullWidth />
      </CardContent>
    </Card>
  );
}

interface CandidateProps {
  assessment: ReleaseAssessment;
  lineupCount: number;
  onRelease: (assessment: ReleaseAssessment) => void;
  labels: Record<ReleaseRecommendation, string>;
}

function ReleaseAction({ assessment, lineupCount, onRelease, fullWidth = false }: CandidateProps & { fullWidth?: boolean }) {
  const t = useI18n();
  const { player } = assessment;
  const name = `${player.firstName} ${player.lastName}`;
  const lineupNote = lineupCount > 0 ? ` (${t.inLineups.toLowerCase()} ${lineupCount} ${t.lineupsSuffix})` : '';
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className={fullWidth ? 'w-full' : 'h-8 px-2.5 text-xs'}>
          <Trash2 className="size-3.5 mr-1" /> {t.release}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t.releasePlayerTitle} {name}?</AlertDialogTitle>
          <AlertDialogDescription className="text-xs sm:text-sm">
            {t.releasePlayerBody}{lineupNote}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel className="text-xs sm:text-sm">{t.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={() => onRelease(assessment)} className="bg-destructive hover:bg-destructive/90 text-xs sm:text-sm">
            {t.confirmRelease}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
