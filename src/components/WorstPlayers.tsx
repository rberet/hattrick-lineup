'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Trash2, UserMinus, Users } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { assessReleaseCandidates, ReleaseAssessment, ReleaseRecommendation } from '@/lib/squad-analysis';
import { POSITION_SHORT_LABELS } from '@/lib/formations';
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

const RECOMMENDATION_LABELS: Record<ReleaseRecommendation, string> = {
  release: 'Otpusti',
  review: 'Provjeri',
  keep: 'Zadrži',
};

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
  const { players, lineups, removePlayer } = useAppStore();
  const [filter, setFilter] = useState<CandidateFilter>('candidates');
  const [releasedName, setReleasedName] = useState<string | null>(null);

  const assessments = useMemo(() => assessReleaseCandidates(players), [players]);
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
          <h2 className="text-xl font-semibold">Nema igrača za analizu</h2>
          <p className="mt-2 text-sm text-muted-foreground">Prvo uvezi roster kako bi se prikazali kandidati za otpuštanje.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <section aria-labelledby="worst-players-title" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-destructive">
            <ShieldAlert className="size-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Analiza rostera</span>
          </div>
          <h2 id="worst-players-title" className="text-2xl font-bold tracking-tight">Najgori igrači</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Najniži score znači slabiji razlog za zadržavanje. Preporuka je pomoć pri odluci, ne automatska presuda.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Filtriraj preporuke">
          <Button variant={filter === 'candidates' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('candidates')} aria-pressed={filter === 'candidates'}>
            Kandidati ({releaseCount + reviewCount})
          </Button>
          <Button variant={filter === 'release' ? 'destructive' : 'outline'} size="sm" onClick={() => setFilter('release')} aria-pressed={filter === 'release'}>
            Za otpust ({releaseCount})
          </Button>
          <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')} aria-pressed={filter === 'all'}>
            Svi ({players.length})
          </Button>
        </div>
      </div>

      {releasedName && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4 shrink-0" />
          {releasedName} je uklonjen iz rostera i svih postava.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Za otpust" value={releaseCount} icon={<UserMinus className="size-4" />} tone="danger" />
        <SummaryCard label="Za provjeru" value={reviewCount} icon={<AlertTriangle className="size-4" />} tone="warning" />
        <SummaryCard label="Ukupno igrača" value={players.length} icon={<Users className="size-4" />} tone="neutral" />
      </div>

      <div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          Score zadržavanja: pozicijska kvaliteta 32%, svestranost 16%, potencijal 12%, TSI 10%, forma 8%, odnos plate i učinka 8%, iskustvo 5%, dostupnost 5%, specijalnost 2% i lojalnost 2%.
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nema igrača u odabranom filtru.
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
              />
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Igrač</th>
                    <th className="px-4 py-3 font-semibold">Score zadržavanja</th>
                    <th className="px-4 py-3 font-semibold">Najbolja uloga</th>
                    <th className="px-4 py-3 font-semibold">Ključni razlozi</th>
                    <th className="px-4 py-3 text-right font-semibold">Akcija</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.map((assessment) => (
                    <CandidateRow
                      key={assessment.player.id}
                      assessment={assessment}
                      lineupCount={lineupUsage.get(assessment.player.id) ?? 0}
                      onRelease={handleRelease}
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
    <Card className="gap-0 py-4">
      <CardContent className="flex items-center justify-between px-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
        </div>
        <div className={`rounded-lg p-2 ${toneClass}`}>{icon}</div>
      </CardContent>
    </Card>
  );
}

function ScoreDisplay({ assessment }: { assessment: ReleaseAssessment }) {
  const width = Math.max(3, assessment.retentionScore);
  return (
    <div className="min-w-36">
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="font-bold tabular-nums">{assessment.retentionScore.toFixed(1)}</span>
        <Badge variant={recommendationBadge(assessment.recommendation)}>{RECOMMENDATION_LABELS[assessment.recommendation]}</Badge>
      </div>
      <div
        role="progressbar"
        aria-label={`Score zadržavanja ${assessment.retentionScore} od 100`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={assessment.retentionScore}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={`h-full rounded-full ${scoreBarColor(assessment.recommendation)}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function CandidateRow({ assessment, lineupCount, onRelease }: CandidateProps) {
  const { player } = assessment;
  return (
    <tr className="transition-colors hover:bg-muted/30">
      <td className="px-4 py-4">
        <div className="font-semibold">#{assessment.rank} {player.firstName} {player.lastName}</div>
        <div className="mt-1 text-xs text-muted-foreground">{player.age} god. · forma {player.form} · TSI {player.tsi.toLocaleString()}</div>
      </td>
      <td className="px-4 py-4"><ScoreDisplay assessment={assessment} /></td>
      <td className="px-4 py-4">
        <div className="font-medium">{POSITION_SHORT_LABELS[assessment.bestPosition]} · {assessment.bestRating.toFixed(1)}</div>
        <div className="mt-1 text-xs text-muted-foreground">Top 3 prosjek: {assessment.versatilityRating.toFixed(1)}</div>
      </td>
      <td className="max-w-sm px-4 py-4">
        <div className="flex flex-wrap gap-1.5">
          {assessment.reasons.slice(0, 3).map((reason) => <Badge key={reason} variant="outline" className="font-normal">{reason}</Badge>)}
          {lineupCount > 0 && <Badge variant="secondary">U {lineupCount} postava</Badge>}
        </div>
      </td>
      <td className="px-4 py-4 text-right"><ReleaseAction assessment={assessment} lineupCount={lineupCount} onRelease={onRelease} /></td>
    </tr>
  );
}

function CandidateCard({ assessment, lineupCount, onRelease }: CandidateProps) {
  const { player } = assessment;
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>#{assessment.rank} {player.firstName} {player.lastName}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{player.age} god. · forma {player.form} · TSI {player.tsi.toLocaleString()}</p>
          </div>
          <Badge variant={recommendationBadge(assessment.recommendation)}>{RECOMMENDATION_LABELS[assessment.recommendation]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-4">
        <ScoreDisplay assessment={assessment} />
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-sm">
          <div><span className="block text-xs text-muted-foreground">Najbolja uloga</span><strong>{POSITION_SHORT_LABELS[assessment.bestPosition]} · {assessment.bestRating.toFixed(1)}</strong></div>
          <div><span className="block text-xs text-muted-foreground">Plata</span><strong>{player.salary.toLocaleString()}</strong></div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {assessment.reasons.map((reason) => <Badge key={reason} variant="outline" className="whitespace-normal text-left font-normal">{reason}</Badge>)}
          {lineupCount > 0 && <Badge variant="secondary">U {lineupCount} postava</Badge>}
        </div>
        <ReleaseAction assessment={assessment} lineupCount={lineupCount} onRelease={onRelease} fullWidth />
      </CardContent>
    </Card>
  );
}

interface CandidateProps {
  assessment: ReleaseAssessment;
  lineupCount: number;
  onRelease: (assessment: ReleaseAssessment) => void;
}

function ReleaseAction({ assessment, lineupCount, onRelease, fullWidth = false }: CandidateProps & { fullWidth?: boolean }) {
  const { player } = assessment;
  const name = `${player.firstName} ${player.lastName}`;
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm" className={fullWidth ? 'w-full' : undefined}>
          <Trash2 className="size-4" /> Otpusti
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Otpustiti igrača {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Igrač će biti trajno uklonjen iz lokalnog rostera{lineupCount > 0 ? ` i iz ${lineupCount} spremljenih postava` : ''}. Povrat je moguć samo ponovnim uvozom ili iz backupa.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Odustani</AlertDialogCancel>
          <AlertDialogAction onClick={() => onRelease(assessment)}>Da, otpusti igrača</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
