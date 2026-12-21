'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useI18n } from '@/lib/i18n';
import {
  calculateTeamRatings,
  calculateEffectiveTeamRatings,
  calculateTacticLevel,
} from '@/lib/ratings';
import { calculateMatchPrediction } from '@/lib/match-prediction';
import { evaluateManMarking, type ManMarkingAlignment } from '@/lib/man-marking';
import { TeamRatings, TacticType, Specialty } from '@/types/hattrick';
import { Swords, Trophy, Target, TrendingUp, Percent, Shield, Crosshair, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MatchPredictorProps {
  lineupId?: string;
}

export function MatchPredictor({ lineupId }: MatchPredictorProps) {
  const {
    players,
    lineups,
    opponentRatings,
    setOpponentRatings,
    opponentTactic,
    setOpponentTactic,
    opponentTacticLevel,
    setOpponentTacticLevel,
    homeAdvantage,
    setHomeAdvantage,
    matchWeather,
    matchContext,
  } = useAppStore(
    useShallow((s) => ({
      players: s.players,
      lineups: s.lineups,
      opponentRatings: s.opponentRatings,
      setOpponentRatings: s.setOpponentRatings,
      opponentTactic: s.opponentTactic,
      setOpponentTactic: s.setOpponentTactic,
      opponentTacticLevel: s.opponentTacticLevel,
      setOpponentTacticLevel: s.setOpponentTacticLevel,
      homeAdvantage: s.homeAdvantage,
      setHomeAdvantage: s.setHomeAdvantage,
      matchWeather: s.matchWeather,
      matchContext: s.matchContext,
    }))
  );
  const t = useI18n();
  const [showManMarking, setShowManMarking] = useState(false);
  const [markerId, setMarkerId] = useState<string>('');
  const [targetSkill, setTargetSkill] = useState<number>(12);
  const [targetSpec, setTargetSpec] = useState<Specialty>('none');
  const [alignment, setAlignment] = useState<ManMarkingAlignment>('direct');

  const lineup = lineupId ? lineups.find((l) => l.id === lineupId) : null;

  const yourRatings = useMemo(() => {
    if (!lineup) return null;
    const base = calculateTeamRatings(players, lineup.players, matchWeather);
    // Exclude location here so homeAdvantage slider below is the single venue control
    return calculateEffectiveTeamRatings(base, lineup.tacticType, lineup.playStyle, {
      ...matchContext,
      location: 'away',
    }).ratings;
  }, [players, lineup, matchWeather, matchContext]);

  const homeTacticLevel = useMemo(() => {
    if (!lineup) return 0;
    return calculateTacticLevel(players, lineup.players, lineup.tacticType, matchWeather);
  }, [players, lineup, matchWeather]);

  const prediction = useMemo(() => {
    if (!yourRatings || !lineup) return null;
    return calculateMatchPrediction(yourRatings, opponentRatings, homeAdvantage, {
      homeTactic: lineup.tacticType,
      homeTacticLevel,
      awayTactic: opponentTactic,
      awayTacticLevel: opponentTacticLevel,
    });
  }, [
    yourRatings,
    lineup,
    opponentRatings,
    homeAdvantage,
    homeTacticLevel,
    opponentTactic,
    opponentTacticLevel,
  ]);

  const eligibleMarkers = useMemo(() => {
    if (!lineup) return [];
    const markerPositions = new Set([
      'rightBack',
      'rightCentralDefender',
      'centralDefender',
      'leftCentralDefender',
      'leftBack',
      'rightInnerMidfield',
      'innerMidfield',
      'leftInnerMidfield',
    ]);
    const ids = new Set(
      lineup.players.filter((lp) => markerPositions.has(lp.position)).map((lp) => lp.playerId)
    );
    return players
      .filter((p) => ids.has(p.id) && p.injuryLevel <= 0 && p.cards < 2)
      .sort((a, b) => b.skills.defending - a.skills.defending);
  }, [players, lineup]);

  const activeMarker =
    eligibleMarkers.find((p) => p.id === markerId) ?? eligibleMarkers[0];

  const manMarkingResult = useMemo(() => {
    if (!activeMarker) return null;
    return evaluateManMarking({
      marker: activeMarker,
      targetPrimarySkill: targetSkill,
      targetSpecialty: targetSpec,
      alignment,
      weather: matchWeather,
    });
  }, [activeMarker, targetSkill, targetSpec, alignment, matchWeather]);

  const updateOpponentRating = (key: keyof TeamRatings, value: number) => {
    setOpponentRatings({ ...opponentRatings, [key]: Math.max(0, value) });
  };

  if (!lineup || !yourRatings) {
    return (
      <Card className="border-dashed h-full flex flex-col justify-center">
        <CardContent className="py-8 text-center text-muted-foreground font-normal">
          <Swords className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm font-normal">{t.selectLineupPrompt}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-border/60 shadow-xs hover:shadow-sm transition-shadow">
      <CardHeader className="bg-muted/30 pb-3 pt-3.5 px-4 sm:px-6">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-normal">
          <div className="p-1.5 bg-primary/10 rounded-lg shrink-0 text-primary">
            <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          </div>
          <span>{t.matchPredictor}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4 px-3.5 sm:px-6">
        {/* Home Advantage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm font-normal">
            <Label htmlFor="home-advantage-slider" className="font-normal">{t.homeAdvantage}</Label>
            <Badge variant="secondary" className="font-mono text-xs font-normal">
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
          <p className="text-xs text-muted-foreground font-normal">
            {t.homeAdvantageNote}
          </p>
        </div>

        <Separator />

        {/* Opponent Ratings */}
        <div className="space-y-2.5">
          <h4 className="font-normal flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wider">
            <Target className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            {t.opponentRatings}
          </h4>
          
          <div className="space-y-2">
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
              <span className="text-[10px] uppercase font-normal text-blue-600 dark:text-blue-400 flex items-center gap-1">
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
              <span className="text-[10px] uppercase font-normal text-rose-600 dark:text-rose-400 flex items-center gap-1">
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

            {/* Opponent Tactic */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="col-span-2 space-y-1">
                <Label className="text-[10px] uppercase text-muted-foreground font-normal">
                  Opponent Tactic
                </Label>
                <Select
                  value={opponentTactic}
                  onValueChange={(v) => setOpponentTactic(v as TacticType)}
                >
                  <SelectTrigger className="h-8 text-xs font-normal">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['normal', 'pressing', 'counterAttacks', 'attackInTheMiddle', 'attackOnWings', 'playCreatively', 'longShots'] as TacticType[]).map((tac) => (
                      <SelectItem key={tac} value={tac} className="text-xs">
                        {t.tacticName[tac]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="opp-tactic-level" className="text-[10px] uppercase text-muted-foreground font-normal">
                  Lvl
                </Label>
                <Input
                  id="opp-tactic-level"
                  type="number"
                  min={1}
                  max={25}
                  step={1}
                  disabled={opponentTactic === 'normal'}
                  value={opponentTacticLevel}
                  onChange={(e) => setOpponentTacticLevel(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="h-8 text-xs font-mono text-center"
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
              className="space-y-4"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              key="prediction"
            >
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-normal text-primary uppercase tracking-wider">
                <TrendingUp className="w-4 h-4" />
                {t.matchAnalysis}
              </div>

              {/* Possession */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs uppercase tracking-wider font-normal text-muted-foreground">
                  <span>{t.possessionLabel}</span>
                  <span className="font-normal text-foreground tabular-nums font-mono">
                    {(prediction.homePossession * 100).toFixed(0)}% : {((1 - prediction.homePossession) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden relative">
                  <motion.div
                    className="h-full bg-gradient-to-r from-emerald-500 to-primary absolute left-0 top-0 bottom-0"
                    initial={{ width: 0 }}
                    animate={{ width: `${prediction.homePossession * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                  <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-background z-10" />
                </div>
              </div>

              {/* Expected Goals */}
              <div className="grid grid-cols-2 gap-2.5">
                <motion.div 
                  className="text-center p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase font-normal tracking-wider text-muted-foreground mb-0.5">{t.yourXg}</p>
                  <p className="text-2xl sm:text-3xl font-normal text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
                    {prediction.expectedHomeGoals.toFixed(1)}
                  </p>
                </motion.div>
                <motion.div 
                  className="text-center p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20"
                  whileHover={{ scale: 1.02 }}
                >
                  <p className="text-[10px] uppercase font-normal tracking-wider text-muted-foreground mb-0.5">{t.opponentXg}</p>
                  <p className="text-2xl sm:text-3xl font-normal text-rose-600 dark:text-rose-400 tabular-nums font-mono">
                    {prediction.expectedAwayGoals.toFixed(1)}
                  </p>
                </motion.div>
              </div>

              {/* Win Probabilities */}
              <div className="space-y-2">
                <p className="text-xs uppercase font-normal tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5" />
                  {t.outcomeProbability}
                </p>
                <div className="flex gap-2 h-20 sm:h-22 items-end pt-2">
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
                className="p-3 rounded-xl bg-muted/50 border border-border/60 text-center relative overflow-hidden"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <Trophy className={`w-6 h-6 mx-auto mb-1 ${
                  prediction.homeWinProbability > 0.5 ? 'text-amber-500' : 'text-muted-foreground'
                }`} />
                <p className="font-normal text-sm sm:text-base text-foreground">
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

        {/* Man-Marking Calculator */}
        {eligibleMarkers.length > 0 && (
          <div className="pt-2 border-t border-dashed space-y-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowManMarking((v) => !v)}
              className="w-full h-7 px-2 justify-between text-xs text-muted-foreground hover:text-foreground font-normal"
            >
              <span className="flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-primary" />
                Man-Marking Calculator
              </span>
              {showManMarking ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </Button>

            {showManMarking && manMarkingResult && activeMarker && (
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase text-muted-foreground font-normal">Marker</Label>
                    <Select value={activeMarker.id} onValueChange={setMarkerId}>
                      <SelectTrigger className="h-8 text-xs font-normal">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {eligibleMarkers.map((p) => (
                          <SelectItem key={p.id} value={p.id} className="text-xs">
                            {p.firstName} {p.lastName} (Def {p.skills.defending})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mm-target-skill" className="text-[10px] uppercase text-muted-foreground font-normal">
                      Target Skill
                    </Label>
                    <Input
                      id="mm-target-skill"
                      type="number"
                      min={1}
                      max={20}
                      value={targetSkill}
                      onChange={(e) => setTargetSkill(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="h-8 text-xs font-mono text-center"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase text-muted-foreground font-normal">Alignment</Label>
                    <Select value={alignment} onValueChange={(v) => setAlignment(v as ManMarkingAlignment)}>
                      <SelectTrigger className="h-8 text-xs font-normal">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="direct" className="text-xs">Direct sector</SelectItem>
                        <SelectItem value="adjacent" className="text-xs">Adjacent sector</SelectItem>
                        <SelectItem value="opposite" className="text-xs">Opposite sector</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase text-muted-foreground font-normal">Target Spec</Label>
                    <Select value={targetSpec} onValueChange={(v) => setTargetSpec(v as Specialty)}>
                      <SelectTrigger className="h-8 text-xs font-normal">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(['none', 'technical', 'quick', 'powerful', 'unpredictable', 'head'] as Specialty[]).map((sp) => (
                          <SelectItem key={sp} value={sp} className="text-xs">
                            {t.specialty[sp]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center pt-1">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-[9px] uppercase text-muted-foreground">Target</p>
                    <p className="font-mono text-emerald-600 dark:text-emerald-400">
                      −{manMarkingResult.targetReductionPercent}%
                    </p>
                  </div>
                  <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <p className="text-[9px] uppercase text-muted-foreground">Marker</p>
                    <p className="font-mono text-rose-600 dark:text-rose-400">
                      −{manMarkingResult.markerLossPercent}%
                    </p>
                  </div>
                  <div className="p-1.5 rounded-lg bg-background/70 border border-border/50">
                    <p className="text-[9px] uppercase text-muted-foreground">Net Swing</p>
                    <p className={`font-mono ${manMarkingResult.netSkillSwing >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {manMarkingResult.netSkillSwing >= 0 ? '+' : ''}{manMarkingResult.netSkillSwing}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[10px] text-muted-foreground">Verdict</span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-normal uppercase ${
                      manMarkingResult.verdict === 'recommended'
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : manMarkingResult.verdict === 'situational'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {manMarkingResult.verdict}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        )}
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
      <Label htmlFor={inputId} className="text-[10px] uppercase text-muted-foreground font-normal truncate block">{label}</Label>
      <Input
        id={inputId}
        type="number"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        min={0}
        max={50}
        step={0.5}
        className={`h-8 sm:h-9 text-xs sm:text-sm font-mono text-center font-normal tabular-nums px-1 ${borderStyle}`}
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
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-normal text-white tabular-nums font-mono">
              {pct}%
            </span>
          )}
        </motion.div>
      </div>
      <div className="text-center mt-1 pt-1 border-t border-dashed border-border/60">
        <p className="text-[9px] sm:text-[10px] uppercase font-normal text-muted-foreground truncate">{label}</p>
        {value <= 0.15 && (
          <p className="text-[10px] font-normal tabular-nums font-mono">{pct}%</p>
        )}
      </div>
    </div>
  );
}
