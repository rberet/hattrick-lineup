'use client';

import { useMemo } from 'react';
import { Player, Lineup } from '@/types/hattrick';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { evaluateWeatherAndSynergy, type MatchWeather } from '@/lib/weather';
import {
  Zap,
  ShieldAlert,
  Sparkles,
  Flame,
  Brain,
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  Flag,
} from 'lucide-react';

interface SpecialtiesSynergyBarProps {
  players: Player[];
  lineup: Lineup;
}

const WEATHER_OPTIONS: Array<{ value: MatchWeather; icon: typeof Sun }> = [
  { value: 'sunny', icon: Sun },
  { value: 'partlyCloudy', icon: CloudSun },
  { value: 'overcast', icon: Cloud },
  { value: 'rain', icon: CloudRain },
];

export function SpecialtiesSynergyBar({ players, lineup }: SpecialtiesSynergyBarProps) {
  const t = useI18n();
  const { weather, setWeather } = useAppStore(
    useShallow((s) => ({
      weather: s.matchWeather,
      setWeather: s.setMatchWeather,
    }))
  );

  const startingPlayers = useMemo(() => {
    const onFieldIds = new Set(lineup.players.map((lp) => lp.playerId));
    return players.filter((p) => onFieldIds.has(p.id));
  }, [players, lineup.players]);

  const counts = useMemo(() => {
    const map = {
      head: 0,
      quick: 0,
      technical: 0,
      powerful: 0,
      unpredictable: 0,
      regainer: 0,
      support: 0,
      none: 0,
    };
    for (const player of startingPlayers) {
      if (player.specialty in map) {
        map[player.specialty]++;
      }
    }
    return map;
  }, [startingPlayers]);

  const synergy = useMemo(
    () => evaluateWeatherAndSynergy(startingPlayers, weather),
    [startingPlayers, weather]
  );

  if (startingPlayers.length === 0) return null;

  const hasNoHead = counts.head === 0;
  const hasNoQuick = counts.quick === 0;

  return (
    <div className="rounded-xl border border-border/60 bg-card/70 backdrop-blur-xs p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-normal flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          {t.specialtiesSynergy}
        </span>

        {/* Weather selector */}
        <div className="flex items-center gap-1" role="group" aria-label={t.weatherLabel}>
          {WEATHER_OPTIONS.map(({ value, icon: Icon }) => {
            const active = weather === value;
            return (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'ghost'}
                aria-pressed={active}
                onClick={() => setWeather(value)}
                title={t.weather[value]}
                className={`h-6 px-2 text-[10px] font-normal ${
                  active ? '' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3 h-3 sm:mr-1" aria-hidden="true" />
                <span className="hidden sm:inline">{t.weather[value]}</span>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Specialty counts + Corner threat */}
      <div className="flex flex-wrap items-center gap-1.5">
        {counts.head > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 font-normal">
            {t.headSpecialists}: {counts.head}
          </Badge>
        )}
        {counts.quick > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-normal flex items-center gap-1">
            <Zap className="w-3 h-3 text-emerald-500" />
            {t.specialty.quick}: {counts.quick}
          </Badge>
        )}
        {counts.technical > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 font-normal">
            {t.specialty.technical}: {counts.technical}
          </Badge>
        )}
        {counts.powerful > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 font-normal flex items-center gap-1">
            <Flame className="w-3 h-3 text-rose-500" />
            {t.specialty.powerful}: {counts.powerful}
          </Badge>
        )}
        {counts.unpredictable > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30 font-normal flex items-center gap-1">
            <Brain className="w-3 h-3 text-purple-500" />
            {t.specialty.unpredictable}: {counts.unpredictable}
          </Badge>
        )}
        {synergy.cornerThreatScore > 0 && (
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 bg-muted/60 text-muted-foreground border-border/60 font-normal flex items-center gap-1 ml-auto">
            <Flag className="w-3 h-3" aria-hidden="true" />
            {t.cornerThreat}: <span className="font-mono text-foreground">{synergy.cornerThreatScore}</span>
          </Badge>
        )}
      </div>

      {/* Weather impact summary */}
      {synergy.impacts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {synergy.impacts.map((impact) => (
            <Badge
              key={impact.player.id}
              variant="outline"
              className={`text-[10px] px-2 py-0.5 font-normal ${
                impact.effect === 'positive'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
              }`}
            >
              {impact.player.firstName} {impact.player.lastName} ({t.specialty[impact.specialty]}):{' '}
              {impact.percentDelta > 0 ? `+${impact.percentDelta}%` : `${impact.percentDelta}%`}
            </Badge>
          ))}
        </div>
      )}

      {hasNoHead && startingPlayers.length >= 8 && (
        <div role="status" className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5 font-normal">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>{t.headWarning}</span>
        </div>
      )}

      {hasNoQuick && startingPlayers.length >= 8 && (
        <div role="status" className="flex items-center gap-1.5 text-xs text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg px-2.5 py-1.5 font-normal">
          <Zap className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{t.quickWarning}</span>
        </div>
      )}
    </div>
  );
}
