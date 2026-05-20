'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/lib/store';
import { calculateTeamRatings } from '@/lib/ratings';
import { TeamRatings, MatchPrediction } from '@/types/hattrick';
import { Swords, Trophy, Target, TrendingUp, Percent } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MatchPredictorProps {
  lineupId?: string;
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

  // Calculate attack vs defense matchups
  const homeRightVsAwayLeft =
    adjustedHomeRatings.rightAttack /
    (adjustedHomeRatings.rightAttack + awayRatings.leftDefense + 0.1);
  const homeCentralVsAwayCentral =
    adjustedHomeRatings.centralAttack /
    (adjustedHomeRatings.centralAttack + awayRatings.centralDefense + 0.1);
  const homeLeftVsAwayRight =
    adjustedHomeRatings.leftAttack /
    (adjustedHomeRatings.leftAttack + awayRatings.rightDefense + 0.1);

  const awayRightVsHomeLeft =
    awayRatings.rightAttack / (awayRatings.rightAttack + adjustedHomeRatings.leftDefense + 0.1);
  const awayCentralVsHomeCentral =
    awayRatings.centralAttack /
    (awayRatings.centralAttack + adjustedHomeRatings.centralDefense + 0.1);
  const awayLeftVsHomeRight =
    awayRatings.leftAttack / (awayRatings.leftAttack + adjustedHomeRatings.rightDefense + 0.1);

  // Expected goals calculation (simplified)
  const homeAttackStrength = (homeRightVsAwayLeft + homeCentralVsAwayCentral + homeLeftVsAwayRight) / 3;
  const awayAttackStrength = (awayRightVsHomeLeft + awayCentralVsHomeCentral + awayLeftVsHomeRight) / 3;

  const expectedHomeGoals = Math.max(0, homeAttackStrength * homePossession * 4);
  const expectedAwayGoals = Math.max(0, awayAttackStrength * (1 - homePossession) * 4);

  // Win probability calculation using Poisson-like approximation
  const goalDiff = expectedHomeGoals - expectedAwayGoals;
  const rawHomeWinProb = 1 / (1 + Math.exp(-goalDiff * 0.8));
  const drawProb = Math.max(0, 0.25 - Math.abs(goalDiff) * 0.05);
  // Distribute remaining probability proportionally between home/away win
  const remaining = 1 - drawProb;
  const homeWinProb = rawHomeWinProb * remaining;
  const awayWinProb = (1 - rawHomeWinProb) * remaining;

  return {
    homeRatings: adjustedHomeRatings,
    awayRatings,
    homePossession,
    expectedHomeGoals,
    expectedAwayGoals,
    homeWinProbability: Math.max(0, Math.min(1, homeWinProb)),
    drawProbability: Math.max(0, Math.min(1, drawProb)),
    awayWinProbability: Math.max(0, Math.min(1, awayWinProb)),
  };
}

export function MatchPredictor({ lineupId }: MatchPredictorProps) {
  const { players, lineups } = useAppStore();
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
      <Card className="border-dashed">
        <CardContent className="py-8 text-center text-muted-foreground">
          <Swords className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>Select a lineup to predict match outcome</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-border/60 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="bg-muted/30 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Swords className="w-5 h-5 text-primary" />
          </div>
          Match Predictor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        {/* Home Advantage */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Home Advantage</Label>
            <Badge variant="secondary" className="font-mono">
              {((homeAdvantage - 1) * 100).toFixed(0)}%
            </Badge>
          </div>
          <Slider
            value={[homeAdvantage]}
            onValueChange={([v]) => setHomeAdvantage(v)}
            min={1}
            max={1.5}
            step={0.05}
            className="cursor-pointer"
          />
          <p className="text-[10px] text-muted-foreground">
            Playing at home typically gives 15-25% bonus to midfield
          </p>
        </div>

        <Separator />

        {/* Opponent Ratings */}
        <div className="space-y-4">
          <h4 className="font-medium flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wider">
            <Target className="w-4 h-4" />
            Opponent Ratings
          </h4>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <RatingInput
              label="Midfield"
              value={opponentRatings.midfield}
              onChange={(v) => updateOpponentRating('midfield', v)}
              highlight
            />
            <div className="col-span-2 grid grid-cols-3 gap-2">
              <RatingInput
                label="L. Def"
                value={opponentRatings.leftDefense}
                onChange={(v) => updateOpponentRating('leftDefense', v)}
              />
              <RatingInput
                label="C. Def"
                value={opponentRatings.centralDefense}
                onChange={(v) => updateOpponentRating('centralDefense', v)}
              />
              <RatingInput
                label="R. Def"
                value={opponentRatings.rightDefense}
                onChange={(v) => updateOpponentRating('rightDefense', v)}
              />
            </div>
            <div className="col-span-2 grid grid-cols-3 gap-2">
              <RatingInput
                label="L. Att"
                value={opponentRatings.leftAttack}
                onChange={(v) => updateOpponentRating('leftAttack', v)}
              />
              <RatingInput
                label="C. Att"
                value={opponentRatings.centralAttack}
                onChange={(v) => updateOpponentRating('centralAttack', v)}
              />
              <RatingInput
                label="R. Att"
                value={opponentRatings.rightAttack}
                onChange={(v) => updateOpponentRating('rightAttack', v)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Prediction Results */}
        <AnimatePresence mode="wait">
          {prediction && (
            <motion.div 
              className="space-y-6"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key="prediction"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <TrendingUp className="w-4 h-4" />
                Match Analysis
              </div>

              {/* Possession */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground">
                  <span>Possession</span>
                  <span className="font-bold text-foreground">
                    {(prediction.homePossession * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden relative">
                  <motion.div
                    className="h-full bg-linear-to-r from-primary to-green-400 absolute left-0 top-0 bottom-0"
                    initial={{ width: 0 }}
                    animate={{ width: `${prediction.homePossession * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                  {/* Center marker */}
                  <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-background z-10" />
                </div>
              </div>

              {/* Expected Goals */}
              <div className="grid grid-cols-2 gap-4">
                <motion.div 
                  className="text-center p-3 rounded-xl bg-green-500/10 border border-green-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Your xG</p>
                  <p className="text-3xl font-black text-green-600 dark:text-green-400">
                    {prediction.expectedHomeGoals.toFixed(1)}
                  </p>
                </motion.div>
                <motion.div 
                  className="text-center p-3 rounded-xl bg-red-500/10 border border-red-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Opponent xG</p>
                  <p className="text-3xl font-black text-red-600 dark:text-red-400">
                    {prediction.expectedAwayGoals.toFixed(1)}
                  </p>
                </motion.div>
              </div>

              {/* Win Probabilities */}
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Percent className="w-3 h-3" />
                  Outcome Probability
                </p>
                <div className="flex gap-2 h-24 items-end">
                  <ProbabilityBar
                    label="Win"
                    value={prediction.homeWinProbability}
                    color="green"
                  />
                  <ProbabilityBar
                    label="Draw"
                    value={prediction.drawProbability}
                    color="gray"
                  />
                  <ProbabilityBar
                    label="Loss"
                    value={prediction.awayWinProbability}
                    color="red"
                  />
                </div>
              </div>

              {/* Overall Assessment */}
              <motion.div 
                className="p-4 rounded-xl bg-linear-to-br from-muted/50 to-muted border border-border/50 text-center relative overflow-hidden"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-primary/50 to-transparent" />
                <Trophy className={`w-8 h-8 mx-auto mb-2 ${
                  prediction.homeWinProbability > 0.5 ? 'text-yellow-500' : 'text-muted-foreground'
                }`} />
                <p className="font-bold text-foreground">
                  {prediction.homeWinProbability > 0.6
                    ? 'Strong favorite to win!'
                    : prediction.homeWinProbability > 0.45
                    ? 'Slight advantage'
                    : prediction.homeWinProbability > 0.35
                    ? 'Evenly matched'
                    : 'Underdog in this match'}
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
  label,
  value,
  onChange,
  highlight = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  highlight?: boolean;
}) {
  return (
    <div className={`space-y-1.5 ${highlight ? 'col-span-2' : ''}`}>
      <Label className="text-[10px] uppercase text-muted-foreground font-semibold">{label}</Label>
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        min={0}
        max={50}
        step={0.5}
        className={`h-9 font-mono text-center ${highlight ? 'border-primary/50 bg-primary/5' : ''}`}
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
    green: 'bg-green-500',
    gray: 'bg-gray-400',
    red: 'bg-red-500',
  }[color];

  return (
    <div className="flex-1 flex flex-col justify-end group">
      <div className="relative w-full flex items-end justify-center">
        <motion.div
          className={`w-full ${bgColor} rounded-t-sm opacity-80 group-hover:opacity-100 transition-opacity relative min-h-1`}
          initial={{ height: 0 }}
          animate={{ height: `${value * 100}%` }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        >
          {value > 0.15 && (
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white/90">
              {(value * 100).toFixed(0)}%
            </span>
          )}
        </motion.div>
      </div>
      <div className="text-center mt-2 pt-2 border-t border-dashed border-border/50">
        <p className="text-[10px] uppercase font-bold text-muted-foreground">{label}</p>
        {value <= 0.15 && (
          <p className="text-[10px] font-bold">{(value * 100).toFixed(0)}%</p>
        )}
      </div>
    </div>
  );
}
