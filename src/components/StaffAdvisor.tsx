'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  recommendStaff,
  recommendHirePlan,
  STAFF_MAX_HIRE,
  STAFF_TOTAL_LIMIT,
  STAFF_WAGE,
  totalStaffWage,
  type StaffLevel,
  type StaffRecommendation,
  type StaffType,
} from '@/lib/staff';
import {
  estimatePlayerHealing,
  getMedicLevelFromStaff,
  estimateExactInjuryFromTsi,
} from '@/lib/healing';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import { UserCog, Wallet, Info, Plus, Trash2, HeartPulse } from 'lucide-react';
import { motion } from 'framer-motion';

const PRIORITY_STYLES: Record<
  StaffRecommendation['priority'],
  { badge: string; bar: string }
> = {
  high: { badge: 'bg-primary/10 text-primary border-primary/30', bar: 'bg-primary' },
  medium: { badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30', bar: 'bg-amber-500' },
  low: { badge: 'bg-muted text-muted-foreground border-border/60', bar: 'bg-muted-foreground/40' },
};

function formatCurrency(value: number): string {
  return value.toLocaleString('en-US');
}

function RecommendationCard({
  rec,
  hiredCount,
  onHire,
}: {
  rec: StaffRecommendation;
  hiredCount: number;
  onHire: (type: StaffType, level: StaffLevel) => void;
}) {
  const t = useI18n();
  const style = PRIORITY_STYLES[rec.priority];
  const maxHire = STAFF_MAX_HIRE[rec.type];
  const atCapacity = hiredCount >= maxHire;

  return (
    <Card className="overflow-hidden border-border/60 hover:border-border transition-colors">
      <div className={`h-1 w-full ${style.bar}`} />
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-normal text-sm sm:text-base truncate">
              {t.staffType[rec.type]}
            </p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 border ${style.badge}`}>
                {t.staffPriority[rec.priority]}
              </Badge>
              <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground text-[10px] px-1.5 py-0">
                {hiredCount}/{maxHire} {t.staffSlots}
              </Badge>
            </div>
          </div>
          <UserCog className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        </div>

        <div className="rounded-lg bg-muted/50 border border-border/40 px-3 py-2.5">
          <p className="text-sm font-normal text-foreground/90">{rec.effect}</p>
          <p className="text-xs text-muted-foreground mt-1">{rec.reason}</p>
        </div>

        <div className="flex items-center justify-between gap-2">
          {rec.level !== null ? (
            <span className="text-xs text-muted-foreground">
              {t.staffLevelShort}{rec.level} · {formatCurrency(rec.wage)} €{t.staffPerWeek}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">{t.staffNoBenefit}</span>
          )}
          <Button
            size="sm"
            variant={atCapacity ? 'ghost' : 'outline'}
            disabled={rec.level === null || atCapacity}
            onClick={() => rec.level && onHire(rec.type, rec.level)}
            className="h-8 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/50 disabled:opacity-40"
          >
            {atCapacity ? (
              <span className="text-muted-foreground">{t.staffSlots}</span>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 mr-1" />
                {t.staffHire}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function StaffAdvisor() {
  const t = useI18n();
  const { players, hiredStaff, clubCash, hireStaff, removeStaff, setClubCash } =
    useAppStore(
      useShallow((s) => ({
        players: s.players,
        hiredStaff: s.hiredStaff,
        clubCash: s.clubCash,
        hireStaff: s.hireStaff,
        removeStaff: s.removeStaff,
        setClubCash: s.setClubCash,
      }))
    );
  const [cashInput, setCashInput] = useState<string>(
    clubCash !== null ? String(clubCash) : ''
  );

  const recommendations = useMemo(
    () =>
      recommendStaff({
        players,
        cash: clubCash ?? undefined,
      }),
    [players, clubCash]
  );

  const hirePlan = useMemo(
    () => recommendHirePlan({ players, cash: clubCash ?? undefined }),
    [players, clubCash]
  );

  const hiredByType = useMemo(() => {
    const map = new Map<StaffType, number>();
    for (const staff of hiredStaff) {
      map.set(staff.type, (map.get(staff.type) ?? 0) + 1);
    }
    return map;
  }, [hiredStaff]);

  const totalWage = useMemo(() => totalStaffWage(hiredStaff), [hiredStaff]);
  const slotsUsed = hiredStaff.length;

  const handleCashCommit = () => {
    const trimmed = cashInput.trim();
    if (trimmed === '') {
      setClubCash(null);
      return;
    }
    const value = Number(trimmed.replace(/[^\d]/g, ''));
    setClubCash(Number.isFinite(value) ? value : null);
  };

  const handleHire = (type: StaffType, level: StaffLevel) => {
    if (hiredStaff.length >= STAFF_TOTAL_LIMIT) return;
    if ((hiredByType.get(type) ?? 0) >= STAFF_MAX_HIRE[type]) return;
    hireStaff({
      id: `staff-${type}-${Date.now().toString(36)}`,
      type,
      level,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header + cash input */}
      <Card className="border-border/60">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <UserCog className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-normal">{t.staffTitle}</h2>
          </div>
          <p className="text-sm text-muted-foreground">{t.staffSubtitle}</p>

          <div className="flex flex-col sm:flex-row sm:items-end gap-2 pt-1">
            <div className="flex-1">
              <label htmlFor="staff-cash-input" className="text-xs font-normal text-muted-foreground block mb-1">
                {t.staffCashLabel}
              </label>
              <Input
                id="staff-cash-input"
                inputMode="numeric"
                placeholder={t.staffCashPlaceholder}
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                onBlur={handleCashCommit}
                onKeyDown={(e) => e.key === 'Enter' && handleCashCommit()}
                className="h-9 bg-background text-sm"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Wallet className="w-4 h-4" aria-hidden="true" />
              <span>
                {t.staffHired}: <span className="font-normal text-foreground">{slotsUsed}</span> {t.staffOf} {STAFF_TOTAL_LIMIT}
              </span>
              <span className="text-muted-foreground/60">·</span>
              <span>
                {t.staffTotalWage}: <span className="font-mono font-normal text-foreground">{formatCurrency(totalWage)} €</span>
              </span>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground/80 flex items-start gap-1.5 border-t border-border/40 pt-3">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            {t.staffNote}
          </p>
        </CardContent>
      </Card>

      {/* Concrete hire plan */}
      <Card className="overflow-hidden border-primary/30">
        <div className="h-1 w-full bg-primary" />
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <UserCog className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-normal">{t.staffHireNow}</h2>
            <Badge variant="outline" className="bg-card border-border/60 text-muted-foreground text-[10px] px-1.5 py-0">
              {hirePlan.slotsUsed} {t.staffOf} {STAFF_TOTAL_LIMIT} {t.staffSlots}
            </Badge>
          </div>

          <p className="text-xs font-normal text-muted-foreground flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            {t.staffHireHint}
          </p>

          <div className="space-y-2">
            {hirePlan.entries.map((entry, index) => (
              <div
                key={`${entry.type}-${index}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-muted/40 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <UserCog className="w-4 h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-normal truncate">{t.staffType[entry.type]}</p>
                    <p className="text-[10px] text-muted-foreground">{entry.effect}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-[11px] px-2 py-0.5">
                    {t.staffLevelLabel} {entry.level}
                  </Badge>
                  <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                    {formatCurrency(entry.wage)} €{t.staffPerWeek}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/40 pt-3">
            <span>{t.staffTotalWage}</span>
            <span className="font-mono font-normal">
              {formatCurrency(hirePlan.totalWage)} €{t.staffPerWeek}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4"
      >
        {recommendations.map((rec) => (
          <RecommendationCard
            key={rec.type}
            rec={rec}
            hiredCount={hiredByType.get(rec.type) ?? 0}
            onHire={handleHire}
          />
        ))}
      </motion.div>

      {/* Hired staff list */}
      {hiredStaff.length > 0 && (
        <Card className="border-border/60">
          <CardContent className="p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-normal">{t.staffHired}</h3>
            <div className="space-y-2">
              {hiredStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/40 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCog className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-normal truncate">
                        {t.staffType[staff.type]}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {t.staffLevelShort}{staff.level} · {formatCurrency(STAFF_WAGE[staff.level])} €{t.staffPerWeek}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 shrink-0"
                    onClick={() => removeStaff(staff.id)}
                    title={t.delete}
                    aria-label={`${t.delete} ${t.staffType[staff.type]}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Injury Healing Estimator */}
      <HealingEstimatorCard players={players} hiredStaff={hiredStaff} />
    </div>
  );
}

function HealingEstimatorCard({
  players,
  hiredStaff,
}: {
  players: import('@/types/hattrick').Player[];
  hiredStaff: import('@/lib/staff').HiredStaff[];
}) {
  const t = useI18n();
  const [tsiBefore, setTsiBefore] = useState('');
  const [tsiAfter, setTsiAfter] = useState('');

  const medicLevel = getMedicLevelFromStaff(hiredStaff);
  const injuredList = useMemo(
    () =>
      players
        .filter((p) => p.injuryLevel >= 0)
        .map((p) => ({
          current: estimatePlayerHealing(p, medicLevel),
          withMaxMedic: estimatePlayerHealing(p, 5),
        }))
        .sort((a, b) => b.current.player.injuryLevel - a.current.player.injuryLevel),
    [players, medicLevel]
  );

  const exactWeeks = useMemo(() => {
    const before = Number.parseFloat(tsiBefore);
    const after = Number.parseFloat(tsiAfter);
    if (!Number.isFinite(before) || !Number.isFinite(after)) return null;
    return estimateExactInjuryFromTsi(before, after);
  }, [tsiBefore, tsiAfter]);

  return (
    <Card className="border-border/60">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-rose-500" aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-normal">{t.healingTitle}</h3>
          </div>
          <Badge variant="outline" className="text-[11px] font-mono font-normal">
            {t.staffType.medic}: {t.staffLevelShort}{medicLevel}
          </Badge>
        </div>

        {injuredList.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t.healingNoInjured}</p>
        ) : (
          <div className="space-y-2">
            {injuredList.map(({ current, withMaxMedic }) => (
              <div
                key={current.player.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-muted/30 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-normal text-foreground">
                    {current.player.firstName} {current.player.lastName}
                  </span>{' '}
                  <span className="text-muted-foreground">
                    ({current.player.age}{t.ageSuffix} · {current.player.injuryLevel === 0 ? t.healingBruised : `+${current.player.injuryLevel}`})
                  </span>
                </div>
                {current.permanent ? (
                  <Badge variant="destructive" className="text-[10px] font-normal">
                    {t.healingPermanent}
                  </Badge>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span>
                      {t.healingBruised}: <strong>{current.daysToBruised} {t.daysShort}</strong>
                    </span>
                    <span>
                      {t.healingHealthy}: <strong>{current.daysToHealthy} {t.daysShort}</strong>
                    </span>
                    {medicLevel < 5 && withMaxMedic.daysToHealthy < current.daysToHealthy && (
                      <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-normal">
                        {t.staffLevelShort}5: {withMaxMedic.daysToHealthy} {t.daysShort} (-{current.daysToHealthy - withMaxMedic.daysToHealthy})
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TSI exact sublevel calculator */}
        <div className="pt-3 border-t border-border/40 space-y-2">
          <p className="text-xs text-muted-foreground">{t.healingTsiCalcLabel}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min={0}
              aria-label={t.healingTsiBefore}
              placeholder={t.healingTsiBefore}
              value={tsiBefore}
              onChange={(e) => setTsiBefore(e.target.value)}
              className="w-36 h-8 text-xs font-mono"
            />
            <Input
              type="number"
              min={0}
              aria-label={t.healingTsiAfter}
              placeholder={t.healingTsiAfter}
              value={tsiAfter}
              onChange={(e) => setTsiAfter(e.target.value)}
              className="w-36 h-8 text-xs font-mono"
            />
            {exactWeeks !== null && (
              <Badge variant="secondary" className="font-mono text-xs font-normal">
                ≈ +{exactWeeks.toFixed(2)} {t.trainingWeeksShort}
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}