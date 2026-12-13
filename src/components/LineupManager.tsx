'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { FORMATIONS } from '@/lib/formations';
import { LineupBuilder } from '@/components/LineupBuilder';
import { TeamRatingsCard } from '@/components/TeamRatingsCard';
import { MatchPredictor } from '@/components/MatchPredictor';
import { Plus, MoreVertical, Trash2, Copy, Edit, Layout, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useI18n } from '@/lib/i18n';

export function LineupManager() {
  const { lineups, currentLineupId, setCurrentLineup, createLineup, deleteLineup, updateLineup } =
    useAppStore(
      useShallow((s) => ({
        lineups: s.lineups,
        currentLineupId: s.currentLineupId,
        setCurrentLineup: s.setCurrentLineup,
        createLineup: s.createLineup,
        deleteLineup: s.deleteLineup,
        updateLineup: s.updateLineup,
      }))
    );
  const t = useI18n();
  const [newLineupOpen, setNewLineupOpen] = useState(false);
  const [newLineupName, setNewLineupName] = useState('');
  const [newLineupFormation, setNewLineupFormation] = useState('442');
  const [editingLineup, setEditingLineup] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleCreateLineup = () => {
    if (!newLineupName.trim()) return;
    createLineup(newLineupName.trim(), newLineupFormation);
    setNewLineupName('');
    setNewLineupOpen(false);
  };

  const handleDuplicateLineup = (id: string) => {
    const lineup = lineups.find((l) => l.id === id);
    if (!lineup) return;
    
    const newId = createLineup(`${lineup.name} (${t.duplicate})`, lineup.formation);
    updateLineup(newId, {
      players: [...lineup.players],
      captain: lineup.captain,
      setPiecesTaker: lineup.setPiecesTaker,
      penalties: lineup.penalties,
      reserves: lineup.reserves ? { ...lineup.reserves } : undefined,
      tacticType: lineup.tacticType,
      tacticSkill: lineup.tacticSkill,
      playStyle: lineup.playStyle,
    });
  };

  const handleRename = (id: string) => {
    if (!editName.trim()) return;
    updateLineup(id, { name: editName.trim() });
    setEditingLineup(null);
    setEditName('');
  };

  const currentLineup = lineups.find((l) => l.id === currentLineupId);

  return (
    <div className="space-y-6">
      {/* Lineup Tabs */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-normal flex items-center gap-2">
            <Layout className="w-5 h-5 text-primary" />
            {t.yourLineups}
          </h2>
          <Dialog open={newLineupOpen} onOpenChange={setNewLineupOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="shadow-sm">
                <Plus className="w-4 h-4 mr-2" />
                {t.newLineup}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t.createNewLineup}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="lineup-name">{t.lineupName}</Label>
                  <Input
                    id="lineup-name"
                    value={newLineupName}
                    onChange={(e) => setNewLineupName(e.target.value)}
                    placeholder={t.lineupNamePlaceholder}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateLineup()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="formation">{t.formation}</Label>
                  <Select value={newLineupFormation} onValueChange={setNewLineupFormation}>
                    <SelectTrigger id="formation" aria-label={t.formation}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FORMATIONS.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">{t.cancel}</Button>
                  </DialogClose>
                  <Button onClick={handleCreateLineup}>{t.createLineup}</Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <ScrollArea className="w-full pb-4">
          <div className="flex items-center gap-3">
            <AnimatePresence mode="popLayout">
              {lineups.map((lineup) => (
                <motion.div
                  key={lineup.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative group"
                >
                  {editingLineup === lineup.id ? (
                    <div className="flex items-center gap-2 bg-card p-1 rounded-lg border shadow-sm w-48">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={() => handleRename(lineup.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRename(lineup.id);
                          if (e.key === 'Escape') setEditingLineup(null);
                        }}
                        className="h-8 text-sm"
                        autoFocus
                      />
                    </div>
                  ) : (
                    <div className="relative">
                      <Button
                        variant={currentLineupId === lineup.id ? 'default' : 'outline'}
                        aria-pressed={currentLineupId === lineup.id}
                        className={`h-auto py-2 px-3 flex flex-col items-start gap-1 min-w-35 transition-all ${
                          currentLineupId === lineup.id 
                            ? 'shadow-md ring-2 ring-primary/20 border-primary' 
                            : 'hover:border-primary/50 hover:bg-accent'
                        }`}
                        onClick={() => setCurrentLineup(lineup.id)}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-normal truncate max-w-25">{lineup.name}</span>
                          {currentLineupId === lineup.id && <ChevronRight className="w-3 h-3 opacity-80" aria-hidden="true" />}
                        </div>
                        <div className="flex items-center gap-2 text-xs opacity-80 w-full">
                          <Badge variant={currentLineupId === lineup.id ? "secondary" : "outline"} className="px-1 py-0 h-4 text-[10px] font-normal">
                            {lineup.formation}
                          </Badge>
                          <span className="ml-auto">{lineup.players.length}/11</span>
                        </div>
                      </Button>
                      
                      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 transition-opacity">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 rounded-full bg-background/80 backdrop-blur-sm shadow-sm hover:bg-background"
                              aria-label={`${t.action} ${lineup.name}`}
                            >
                              <MoreVertical className="w-3 h-3" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditName(lineup.name);
                                setEditingLineup(lineup.id);
                              }}
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              {t.rename}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateLineup(lineup.id);
                            }}>
                              <Copy className="w-4 h-4 mr-2" />
                              {t.duplicate}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteLineup(lineup.id);
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              {t.delete}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            
            {lineups.length === 0 && (
              <div className="flex items-center justify-center w-full py-8 text-muted-foreground bg-muted/30 rounded-xl border border-dashed">
                <p className="text-sm">{t.noLineupsYet}</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {currentLineup ? (
          <motion.div
            key={currentLineup.id}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            <LineupBuilder lineupId={currentLineup.id} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TeamRatingsCard lineupId={currentLineup.id} />
              <MatchPredictor lineupId={currentLineup.id} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="border-dashed">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-linear-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <Layout className="w-10 h-10 text-primary" />
                </div>
                <h3 className="text-xl font-normal mb-2">{t.noLineupSelected}</h3>
                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  {t.noLineupSelectedDesc}
                </p>
                <Button onClick={() => setNewLineupOpen(true)} size="lg" className="shadow-md hover:shadow-lg transition-all">
                  <Plus className="w-5 h-5 mr-2" />
                  {t.createFirstLineup}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
