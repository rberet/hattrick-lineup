'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { calculateTeamRatings } from '@/lib/ratings';
import { TeamRatings, MatchPrediction } from '@/types/hattrick';
import { Swords, Trophy, Target, TrendingUp, Percent, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MatchPredictorProps {
  lineupId?: string;
}

/** Poisson probability mass function */
function poissonPmf(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 2; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

/** Compute full scoreline probability matrix and derive outcome probabilities */
function computeOutcomeProbabilities(
  homeXG: number,
  awayXG: number,
  maxGoals: number = 10
): { homeWin: number; draw: number; awayWin: number } {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  
  for (let h = 0; h <= maxGoals; h++) {
    const pH = poissonPmf(homeXG, h);
    for (let a = 0; a <= maxGoals; a++) {
      const pA = poissonPmf(awayXG, a);
      const p = pH * pA;
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
    }
  }

  // Normalize (truncate tail beyond maxGoals)
  const total = homeWin + draw + awayWin;
  return { homeWin: homeWin / total, draw: draw / total, awayWin: awayWin / total };
}

function calculateMatchPrediction(
  homeRatings: TeamRatings,
  awayRatings: TeamRatings,
  homeAdvantage: number = 1.2
): MatchPrediction {
  // Apply home advantage
  const adjustedHomeRatings = {
    midfield: homeRatings.midfield * homeAdvantage,
    rightDefense: homeRatings.rightDefense * homeAdvantage,
    centralDefense: homeRatings.centralDefense * homeAdvantage,
    leftDefense: homeRatings.leftDefense * homeAdvantage,
    rightAttack: homeRatings.rightAttack * homeAdvantage,
    centralAttack: homeRatings.centralAttack * homeAdvantage,
    leftAttack: homeRatings.leftAttack * homeAdvantage,
  };

  // Calculate possession based on midfield
  const totalMidfield = adjustedHomeRatings.midfield + awayRatings.midfield;
  const homePossession = totalMidfield > 0 ? adjustedHomeRatings.midfield / totalMidfield : 0.5;

  // Attack vs defense per sector → sector scoring probability
  const sectorProb = (attack: number, defense: number) =>
    attack / (attack + defense + 0.1);

  const homeSectorProbs = [
    sectorProb(adjustedHomeRatings.rightAttack, awayRatings.leftDefense),
    sectorProb(adjustedHomeRatings.centralAttack, awayRatings.centralDefense),
    sectorProb(adjustedHomeRatings.leftAttack, awayRatings.rightDefense),
  ];
  const awaySectorProbs = [
    sectorProb(awayRatings.rightAttack, adjustedHomeRatings.leftDefense),
    sectorProb(awayRatings.centralAttack, adjustedHomeRatings.centralDefense),
    sectorProb(awayRatings.leftAttack, adjustedHomeRatings.rightDefense),
  ];

  // Expected goals: average sector chance quality × possession × base goal rate
  const avgHome = (homeSectorProbs[0] + homeSectorProbs[1] + homeSectorProbs[2]) / 3;
  const avgAway = (awaySectorProbs[0] + awaySectorProbs[1] + awaySectorProbs[2]) / 3;
  const BASE_GOAL_RATE = 2.6;
  const expectedHomeGoals = Math.max(0, avgHome * homePossession * BASE_GOAL_RATE * 2);
  const expectedAwayGoals = Math.max(0, avgAway * (1 - homePossession) * BASE_GOAL_RATE * 2);

  // Poisson-based outcome probabilities
  const { homeWin, draw, awayWin } = computeOutcomeProbabilities(
    expectedHomeGoals,
    expectedAwayGoals
  );

  return {
    homeRatings: adjustedHomeRatings,
    awayRatings,
    homePossession,
    expectedHomeGoals,
    expectedAwayGoals,
    homeWinProbability: homeWin,
    drawProbability: draw,
    awayWinProbability: awayWin,
  };
}

export function MatchPredictor({ lineupId }: MatchPredictorProps) {
  const { players, lineups } = useAppStore();
  const t = useI18n();
  const [homeAdvantage, setHomeAdvantage] = useState(1.2);
  const [opponentRatings, setOpponentRatings] = useState<TeamRatings>({
    midfield: 10,
    rightDefense: 8,
    centralDefense: 10,
    leftDefense: 8,
    rightAttack: 7,
    centralAttack: 9,
    leftAttack: 7,
  });

  const lineup = lineupId ? lineups.find((l) => l.id === lineupId) : null;

  const yourRatings = useMemo(() => {
    if (!lineup) return null;
    return calculateTeamRatings(players, lineup.players);
  }, [players, lineup]);

  const prediction = useMemo(() => {
    if (!yourRatings) return null;
    return calculateMatchPrediction(yourRatings, opponentRatings, homeAdvantage);
  }, [yourRatings, opponentRatings, homeAdvantage]);

  const updateOpponentRating = (key: keyof TeamRatings, value: number) => {
    setOpponentRatings((prev) => ({ ...prev, [key]: value }));
  };

  if (!lineup || !yourRatings) {
    return (
      <Card className="border-dashed h-full flex flex-col justify-center">
        <CardContent className="py-8 text-center text-muted-foreground">
          <Swords className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">{t.selectLineupPrompt}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="bg-muted/30 pb-4">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <div className="p-2 bg-primary/10 rounded-lg shrink-0">
            <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          </div>
          <span>{t.matchPredictor}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 pt-5 px-3.5 sm:px-6">
        {/* Home Advantage */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <Label htmlFor="home-advantage-slider" className="font-semibold">{t.homeAdvantage}</Label>
            <Badge variant="secondary" className="font-mono text-xs">
              +{((homeAdvantage - 1) * 100).toFixed(0)}%
            </Badge>
          </div>
          <Slider
            id="home-advantage-slider"
            aria-label={t.homeAdvantage}
            value={[homeAdvantage]}
            onValueChange={([v]) => setHomeAdvantage(v)}
            min={1}
            max={1.5}
            step={0.05}
            className="cursor-pointer py-1"
          />
          <p className="text-xs text-muted-foreground">
            {t.homeAdvantageNote}
          </p>
        </div>

        <Separator />

        {/* Opponent Ratings */}
        <div className="space-y-3">
          <h4 className="font-semibold flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wider">
            <Target className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            {t.opponentRatings}
          </h4>
          
          <div className="space-y-2.5">
            {/* Midfield */}
            <div>
              <RatingInput
                id="opp-midfield"
                label={t.midfield}
                value={opponentRatings.midfield}
                onChange={(v) => updateOpponentRating('midfield', v)}
                accent="emerald"
              />
            </div>

            {/* Defense */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <Shield className="w-3 h-3" aria-hidden="true" /> {t.defense}
              </span>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                <RatingInput
                  id="opp-left-defense"
                  label={t.left}
                  value={opponentRatings.leftDefense}
                  onChange={(v) => updateOpponentRating('leftDefense', v)}
                  accent="blue"
                />
                <RatingInput
                  id="opp-central-defense"
                  label={t.center}
                  value={opponentRatings.centralDefense}
                  onChange={(v) => updateOpponentRating('centralDefense', v)}
                  accent="blue"
                />
                <RatingInput
                  id="opp-right-defense"
                  label={t.right}
                  value={opponentRatings.rightDefense}
                  onChange={(v) => updateOpponentRating('rightDefense', v)}
                  accent="blue"
                />
              </div>
            </div>

            {/* Attack */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <Swords className="w-3 h-3" aria-hidden="true" /> {t.attack}
              </span>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                <RatingInput
                  id="opp-left-attack"
                  label={t.left}
                  value={opponentRatings.leftAttack}
                  onChange={(v) => updateOpponentRating('leftAttack', v)}
                  accent="red"
                />
                <RatingInput
                  id="opp-central-attack"
                  label={t.center}
                  value={opponentRatings.centralAttack}
                  onChange={(v) => updateOpponentRating('centralAttack', v)}
                  accent="red"
                />
                <RatingInput
                  id="opp-right-attack"
                  label={t.right}
                  value={opponentRatings.rightAttack}
                  onChange={(v) => updateOpponentRating('rightAttack', v)}
                  accent="red"
                />
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Prediction Results */}
        <AnimatePresence mode="wait">
          {prediction && (
            <motion.div 
              className="space-y-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key="prediction"
            >
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary uppercase tracking-wider">
                <TrendingUp className="w-4 h-4" />
                {t.matchAnalysis}
              </div>

              {/* Possession */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs uppercase tracking-wider font-medium text-muted-foreground">
                  <span>{t.possessionLabel}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {(prediction.homePossession * 100).toFixed(0)}% : {((1 - prediction.homePossession) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2.5 bg-muted rounded-full overflow-hidden relative">
                  <motion.div
                    className="h-full bg-linear-to-r from-emerald-500 to-primary absolute left-0 top-0 bottom-0"
                    initial={{ width: 0 }}
                    animate={{ width: `${prediction.homePossession * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                  {/* Center marker */}
                  <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-background z-10" />
                </div>
              </div>

              {/* Expected Goals */}
              <div className="grid grid-cols-2 gap-2.5">
                <motion.div 
                  className="text-center p-2.5 sm:p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground mb-0.5">{t.yourXg}</p>
                  <p className="text-2xl sm:text-3xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {prediction.expectedHomeGoals.toFixed(1)}
                  </p>
                </motion.div>
                <motion.div 
                  className="text-center p-2.5 sm:p-3 rounded-xl bg-rose-500/10 border border-rose-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground mb-0.5">{t.opponentXg}</p>
                  <p className="text-2xl sm:text-3xl font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {prediction.expectedAwayGoals.toFixed(1)}
                  </p>
                </motion.div>
              </div>

              {/* Win Probabilities */}
              <div className="space-y-2.5">
                <p className="text-xs uppercase font-semibold tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5" />
                  {t.outcomeProbability}
                </p>
                <div className="flex gap-2 h-20 sm:h-24 items-end pt-2">
                  <ProbabilityBar
                    label={t.win}
                    value={prediction.homeWinProbability}
                    color="green"
                  />
                  <ProbabilityBar
                    label={t.draw}
                    value={prediction.drawProbability}
                    color="gray"
                  />
                  <ProbabilityBar
                    label={t.loss}
                    value={prediction.awayWinProbability}
                    color="red"
                  />
                </div>
              </div>

              {/* Overall Assessment */}
              <motion.div 
                className="p-3.5 rounded-xl bg-linear-to-br from-muted/60 to-muted border border-border/60 text-center relative overflow-hidden"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Trophy className={`w-7 h-7 mx-auto mb-1 ${
                  prediction.homeWinProbability > 0.5 ? 'text-amber-500' : 'text-muted-foreground'
                }`} />
                <p className="font-semibold text-sm sm:text-base text-foreground">
                  {prediction.homeWinProbability > 0.6
                    ? t.strongFavorite
                    : prediction.homeWinProbability > 0.45
                    ? t.slightAdvantage
                    : prediction.homeWinProbability > 0.35
                    ? t.evenlyMatched
                    : t.underdog}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

function RatingInput({
  id,
  label,
  value,
  onChange,
  accent = 'neutral',
}: {
  id?: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  accent?: 'emerald' | 'blue' | 'red' | 'neutral';
}) {
  const inputId = id || `rating-input-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const borderStyle = {
    emerald: 'border-emerald-500/30 focus:border-emerald-500 bg-emerald-500/5',
    blue: 'border-blue-500/30 focus:border-blue-500 bg-blue-500/5',
    red: 'border-rose-500/30 focus:border-rose-500 bg-rose-500/5',
    neutral: 'border-border bg-background',
  }[accent];

  return (
    <div className="space-y-1 min-w-0">
      <Label htmlFor={inputId} className="text-[10px] uppercase text-muted-foreground font-semibold truncate block">{label}</Label>
      <Input
        id={inputId}
        type="number"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        min={0}
        max={50}
        step={0.5}
        className={`h-8 sm:h-9 text-xs sm:text-sm font-mono text-center font-medium tabular-nums px-1 ${borderStyle}`}
      />
    </div>
  );
}

function ProbabilityBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: 'green' | 'gray' | 'red';
}) {
  const bgColor = {
    green: 'bg-emerald-500 dark:bg-emerald-400',
    gray: 'bg-slate-400 dark:bg-slate-500',
    red: 'bg-rose-500 dark:bg-rose-400',
  }[color];

  const pct = (value * 100).toFixed(0);

  return (
    <div className="flex-1 flex flex-col justify-end group min-w-0">
      <div className="relative w-full flex items-end justify-center">
        <motion.div
          className={`w-full ${bgColor} rounded-t-md opacity-85 group-hover:opacity-100 transition-opacity relative min-h-2`}
          initial={{ height: 0 }}
          animate={{ height: `${Math.max(8, value * 100)}%` }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        >
          {value > 0.15 && (
            <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-white shadow-xs tabular-nums">
              {pct}%
            </span>
          )}
        </motion.div>
      </div>
      <div className="text-center mt-1.5 pt-1.5 border-t border-dashed border-border/60">
        <p className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground truncate">{label}</p>
        {value <= 0.15 && (
          <p className="text-[10px] font-semibold tabular-nums">{pct}%</p>
        )}
      </div>
    </div>
  );
}

