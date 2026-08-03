'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, FileText, Download, AlertCircle, CheckCircle, Code, Database } from 'lucide-react';
import { parseHattrickData, generateSamplePlayers } from '@/lib/parser';
import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { Lineup } from '@/types/hattrick';

interface ImportDialogProps {
  trigger?: React.ReactNode;
}

function parseApplicationBackup(text: string): { lineups: Lineup[]; teamName?: string } | null {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null) return null;

    const backup = value as Record<string, unknown>;
    if (!Array.isArray(backup.players) || !Array.isArray(backup.lineups)) return null;

    const lineups = backup.lineups
      .filter((lineup): lineup is Record<string, unknown> =>
        typeof lineup === 'object' &&
        lineup !== null &&
        typeof (lineup as Record<string, unknown>).id === 'string' &&
        typeof (lineup as Record<string, unknown>).name === 'string' &&
        typeof (lineup as Record<string, unknown>).formation === 'string' &&
        Array.isArray((lineup as Record<string, unknown>).players)
      )
      .map((lineup) => ({
        ...lineup,
        createdAt: new Date(
          typeof lineup.createdAt === 'string' || typeof lineup.createdAt === 'number'
            ? lineup.createdAt
            : Date.now()
        ),
      })) as unknown as Lineup[];

    return {
      lineups,
      teamName: typeof backup.teamName === 'string' ? backup.teamName : undefined,
    };
  } catch {
    return null;
  }
}

export function ImportDialog({ trigger }: ImportDialogProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [textData, setTextData] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const { setPlayers, importData, players } = useAppStore();

  const importText = (text: string): string => {
    const parsedPlayers = parseHattrickData(text);

    if (parsedPlayers.length === 0) {
      throw new Error('No players found in the data');
    }

    const backup = parseApplicationBackup(text);
    if (backup) {
      importData({
        players: parsedPlayers,
        lineups: backup.lineups,
        teamName: backup.teamName,
      });
      return `Successfully restored ${parsedPlayers.length} players and ${backup.lineups.length} lineups`;
    }

    setPlayers(parsedPlayers);
    return `Successfully imported ${parsedPlayers.length} players`;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = async (file: File) => {
    setError(null);
    setSuccess(null);

    try {
      const text = await file.text();
      setSuccess(importText(text));
      setTimeout(() => setOpen(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleTextImport = () => {
    setError(null);
    setSuccess(null);

    if (!textData.trim()) {
      setError('Please paste your player data');
      return;
    }

    try {
      setSuccess(importText(textData));
      setTextData('');
      setTimeout(() => setOpen(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse data');
    }
  };

  const handleLoadSample = () => {
    const samplePlayers = generateSamplePlayers();
    setPlayers(samplePlayers);
    setSuccess(`Loaded ${samplePlayers.length} sample players`);
    setTimeout(() => setOpen(false), 1500);
  };

  const handleExport = () => {
    const data = JSON.stringify(players, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hattrick-players.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="shadow-sm">
            <Upload className="w-4 h-4 mr-2" />
            Import Players
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Database className="w-5 h-5 text-primary" />
            </div>
            Import Player Data
          </DialogTitle>
          <DialogDescription>
            Import your Hattrick player data from CHPP XML, JSON, or use sample data.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="file" className="mt-2">
          <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1">
            <TabsTrigger value="file">Upload File</TabsTrigger>
            <TabsTrigger value="paste">Paste Data</TabsTrigger>
            <TabsTrigger value="sample">Sample Data</TabsTrigger>
          </TabsList>

          <div className="mt-4 min-h-75">
            <TabsContent value="file" className="space-y-4 m-0 h-full flex flex-col">
              <div
                className={`flex-1 border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 flex flex-col items-center justify-center gap-4 ${
                  isDragging 
                    ? 'border-primary bg-primary/5 scale-[0.99]' 
                    : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept=".xml,.json,.txt,.csv"
                  onChange={handleFileUpload}
                />
                <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                  isDragging ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                }`}>
                  <FileText className="w-8 h-8" />
                </div>
                <Label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center gap-1"
                >
                  <span className="text-lg font-medium">
                    {isDragging ? 'Drop file to import' : 'Drop your file here or click to browse'}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Supports CSV (Hattrick Organizer/Hattrick Youthclub), CHPP XML, JSON
                  </span>
                </Label>
              </div>

              <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg border border-border/50">
                <p className="font-semibold mb-1">Supported Formats:</p>
                <ul className="list-disc list-inside space-y-0.5 opacity-80">
                  <li>CSV exports (e.g. from Hattrick Organizer, Hattrick Youthclub)</li>
                  <li>CHPP XML exports</li>
                  <li>JSON data exports</li>
                  <li>Direct copy/paste from API responses</li>
                </ul>
              </div>
            </TabsContent>

            <TabsContent value="paste" className="space-y-4 m-0 h-full flex flex-col">
              <div className="flex-1 flex flex-col gap-2">
                <Label htmlFor="data-input" className="text-xs font-medium uppercase text-muted-foreground">Paste XML or JSON</Label>
                <textarea
                  id="data-input"
                  className="flex-1 w-full p-4 rounded-xl border bg-muted/30 font-mono text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder='<HattrickData>
  <Player>
    <PlayerID>12345</PlayerID>
    <FirstName>John</FirstName>
    ...
  </Player>
</HattrickData>'
                  value={textData}
                  onChange={(e) => setTextData(e.target.value)}
                />
              </div>
              <Button onClick={handleTextImport} className="w-full">
                <Code className="w-4 h-4 mr-2" />
                Parse & Import
              </Button>
            </TabsContent>

            <TabsContent value="sample" className="space-y-4 m-0 h-full flex flex-col justify-center">
              <div className="text-center py-8 space-y-6">
                <div className="w-20 h-20 mx-auto rounded-full bg-linear-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <Download className="w-10 h-10 text-primary" />
                </div>
                <div className="space-y-2 max-w-sm mx-auto">
                  <h3 className="text-xl font-bold">Load Sample Team</h3>
                  <p className="text-muted-foreground text-sm">
                    Populate the app with a balanced squad of 15 players to test the lineup builder, ratings, and match predictor.
                  </p>
                </div>
                <Button onClick={handleLoadSample} size="lg" className="w-full max-w-xs shadow-md hover:shadow-lg transition-all">
                  Load Sample Players
                </Button>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 p-3 mt-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20"
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-medium">{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 p-3 mt-4 rounded-lg bg-green-500/10 text-green-600 border border-green-500/20"
            >
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-medium">{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {players.length > 0 && (
          <div className="flex justify-between items-center pt-4 border-t mt-4">
            <span className="text-sm text-muted-foreground font-medium">
              Currently managing <span className="text-foreground">{players.length}</span> players
            </span>
            <Button variant="ghost" size="sm" onClick={handleExport} className="text-xs h-8">
              <Download className="w-3 h-3 mr-2" />
              Export JSON
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
