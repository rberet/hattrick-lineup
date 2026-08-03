'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ImportDialog } from '@/components/ImportDialog';
import { PlayerList } from '@/components/PlayerList';
import { WorstPlayers } from '@/components/WorstPlayers';
import { LineupManager } from '@/components/LineupManager';
import { useAppStore } from '@/lib/store';
import { Users, Layout, Trophy, Download, GitFork, UserMinus } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const { players, teamName, exportData } = useAppStore();

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${teamName.replace(/\s+/g, '-').toLowerCase()}-data.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-md sticky top-0 z-50 shadow-xs">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary to-green-700 flex items-center justify-center shadow-lg shadow-primary/20">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">Hattrick Assistant</h1>
                <p className="text-xs text-muted-foreground font-medium">
                  {players.length} players in roster
                </p>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2"
            >
              <ImportDialog />
              <Button variant="outline" size="sm" onClick={handleExport} disabled={players.length === 0} className="hidden sm:flex">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button variant="ghost" size="icon" asChild className="rounded-full">
                <a
                  href="https://github.com/rberet/hattrick-lineup"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open the Hattrick Lineup repository on GitHub"
                >
                  <GitFork className="w-5 h-5" />
                </a>
              </Button>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        <Tabs defaultValue="lineup" className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid w-full max-w-2xl grid-cols-3 p-1 bg-muted/50 backdrop-blur-sm rounded-full">
              <TabsTrigger value="lineup" className="rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm transition-all duration-300">
                <Layout className="w-4 h-4 mr-2" />
                Lineup Builder
              </TabsTrigger>
              <TabsTrigger value="players" className="rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm transition-all duration-300">
                <Users className="w-4 h-4 mr-2" />
                Players ({players.length})
              </TabsTrigger>
              <TabsTrigger value="worst" className="rounded-full data-[state=active]:bg-card data-[state=active]:shadow-sm transition-all duration-300">
                <UserMinus className="w-4 h-4 mr-2" />
                <span className="sm:hidden">Najgori</span>
                <span className="hidden sm:inline">Najgori igrači</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <TabsContent value="lineup" className="space-y-6 m-0 focus-visible:outline-none">
              <LineupManager />
            </TabsContent>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <TabsContent value="worst" className="space-y-6 m-0 focus-visible:outline-none">
              <WorstPlayers />
            </TabsContent>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <TabsContent value="players" className="space-y-6 m-0 focus-visible:outline-none">
              <PlayerList />
            </TabsContent>
          </motion.div>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 mt-auto bg-card/30 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p className="font-medium">
            Hattrick Lineup Assistant
          </p>
          <p className="mt-2 text-xs opacity-70">
            Build optimal lineups with your Hattrick player data
          </p>
        </div>
      </footer>
    </div>
  );
}
