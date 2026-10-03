'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { useI18n } from '@/lib/i18n';
import { generateLineupBBCode, copyToClipboard, type CopyLineupOptions } from '@/lib/bbcode';
import type { Lineup, Player, MatchInfo } from '@/types/hattrick';
import { ClipboardCopy, Check } from 'lucide-react';

interface CopyBbcodeDialogProps {
  players: Player[];
  lineup: Lineup;
  teamName: string;
}

export function CopyBbcodeDialog({ players, lineup, teamName }: CopyBbcodeDialogProps) {
  const t = useI18n();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [matchInfo, setMatchInfo] = useState<MatchInfo>({
    homeTeam: '',
    awayTeam: teamName || 'My Team',
    matchDate: new Date().toLocaleDateString('en-GB'),
    matchTime: '20:00',
    matchId: '',
  });
  const [copyOptions, setCopyOptions] = useState<CopyLineupOptions>({
    includeMatchHeader: true,
    includeReserves: true,
    includeCaptainAndSetPieces: true,
  });

  const handleCopyLineup = async () => {
    const options: CopyLineupOptions = {
      ...copyOptions,
      matchInfo: copyOptions.includeMatchHeader ? matchInfo : undefined,
    };

    const bbcode = generateLineupBBCode(players, lineup, options);
    await copyToClipboard(bbcode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-2.5 hover:bg-green-50 hover:text-green-700 hover:border-green-300 text-xs sm:text-sm"
          >
            <ClipboardCopy className="w-3.5 h-3.5 mr-1.5" />
            {t.copyBbcode}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.copyLineupAsBbcode}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeMatch"
                  checked={copyOptions.includeMatchHeader}
                  onCheckedChange={(checked) =>
                    setCopyOptions((prev) => ({ ...prev, includeMatchHeader: !!checked }))
                  }
                />
                <Label htmlFor="includeMatch" className="text-sm font-medium cursor-pointer">
                  {t.includeMatchHeader}
                </Label>
              </div>

              {copyOptions.includeMatchHeader && (
                <div className="ml-6 space-y-3 p-3 bg-muted/50 rounded-lg border">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="homeTeam" className="text-xs">{t.homeTeam}</Label>
                      <Input
                        id="homeTeam"
                        value={matchInfo.homeTeam}
                        onChange={(e) => setMatchInfo((prev) => ({ ...prev, homeTeam: e.target.value }))}
                        placeholder={t.opponentPlaceholder}
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="awayTeam" className="text-xs">{t.awayTeam}</Label>
                      <Input
                        id="awayTeam"
                        value={matchInfo.awayTeam}
                        onChange={(e) => setMatchInfo((prev) => ({ ...prev, awayTeam: e.target.value }))}
                        placeholder={t.yourTeamPlaceholder}
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="matchDate" className="text-xs">{t.date}</Label>
                      <Input
                        id="matchDate"
                        value={matchInfo.matchDate}
                        onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchDate: e.target.value }))}
                        placeholder="DD.MM.YYYY"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="matchTime" className="text-xs">{t.time}</Label>
                      <Input
                        id="matchTime"
                        value={matchInfo.matchTime}
                        onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchTime: e.target.value }))}
                        placeholder="HH:MM"
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="matchId" className="text-xs">{t.matchIdOptional}</Label>
                    <Input
                      id="matchId"
                      value={matchInfo.matchId}
                      onChange={(e) => setMatchInfo((prev) => ({ ...prev, matchId: e.target.value }))}
                      placeholder="e.g., 760914664"
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeReserves"
                  checked={copyOptions.includeReserves}
                  onCheckedChange={(checked) =>
                    setCopyOptions((prev) => ({ ...prev, includeReserves: !!checked }))
                  }
                />
                <Label htmlFor="includeReserves" className="text-sm font-medium cursor-pointer">
                  {t.includeReserves}
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeCaptain"
                  checked={copyOptions.includeCaptainAndSetPieces}
                  onCheckedChange={(checked) =>
                    setCopyOptions((prev) => ({ ...prev, includeCaptainAndSetPieces: !!checked }))
                  }
                />
                <Label htmlFor="includeCaptain" className="text-sm font-medium cursor-pointer">
                  {t.includeCaptainAndSetPieces}
                </Label>
              </div>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button
              onClick={handleCopyLineup}
              className={copied ? 'bg-green-600 hover:bg-green-600' : ''}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  {t.copied}
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-4 h-4 mr-2" />
                  {t.copyToClipboard}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}