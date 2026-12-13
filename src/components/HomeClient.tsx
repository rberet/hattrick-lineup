'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ImportDialog } from '@/components/ImportDialog';
import { PlayerList } from '@/components/PlayerList';
import { WorstPlayers } from '@/components/WorstPlayers';
import { TrainingAdvisor } from '@/components/TrainingAdvisor';
import { StaffAdvisor } from '@/components/StaffAdvisor';
import { YouthAcademy } from '@/components/YouthAcademy';
import { LineupManager } from '@/components/LineupManager';
import { useAppStore } from '@/lib/store';
import { useShallow } from 'zustand/react/shallow';
import { useIsMounted } from '@/hooks/useIsMounted';
import { I18nProvider, useI18n, LOCALES, type Locale } from '@/lib/i18n';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Users, Layout, Trophy, Download, GitFork, UserMinus, ChevronDown, Coffee, Sun, Moon, Monitor, Dumbbell, UserCog, GraduationCap } from 'lucide-react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, type ReactNode } from 'react';

/**
 * `children` is the server-rendered educational/SEO section. It is rendered
 * inside the I18n provider (so it follows the selected language) and between
 * <main> and <footer> to keep a logical document outline.
 */
export function HomeClient({ children }: { children?: ReactNode }) {
  const isMounted = useIsMounted();
  const locale = useAppStore((s) => s.locale);
  const effectiveLocale: Locale = isMounted ? locale : 'en';

  // Keep <html lang> in sync with the UI language (screen readers, translation
  // prompts and hyphenation depend on it). SSR always ships English.
  useEffect(() => {
    document.documentElement.lang = effectiveLocale;
  }, [effectiveLocale]);

  return (
    <I18nProvider locale={effectiveLocale}>
      <ThemeProvider>
        <HomeContent>{children}</HomeContent>
      </ThemeProvider>
    </I18nProvider>
  );
}

function HomeContent({ children }: { children?: ReactNode }) {
  const isMounted = useIsMounted();
  const { players: storePlayers, teamName: storeTeamName, exportData, locale, setLocale, theme, setTheme } =
    useAppStore(
      useShallow((s) => ({
        players: s.players,
        teamName: s.teamName,
        exportData: s.exportData,
        locale: s.locale,
        setLocale: s.setLocale,
        theme: s.theme,
        setTheme: s.setTheme,
      }))
    );
  const t = useI18n();

  const players = isMounted ? storePlayers : [];
  const teamName = isMounted ? storeTeamName : t.mySquad;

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
    <div className="min-h-screen bg-transparent flex flex-col font-sans">
      {/* WCAG 2.4.1 Skip to main content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-ring text-sm"
      >
        {t.skipToMainContent}
      </a>

      {/* Header */}
      <header className="border-b border-border/50 bg-card/85 backdrop-blur-xl sticky top-0 z-50 shadow-xs">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-2.5 sm:py-3 max-w-7xl">
          <div className="flex items-center justify-between gap-2">
            <motion.div 
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 sm:gap-3.5 min-w-0"
            >
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-emerald-500 via-primary to-green-700 flex items-center justify-center shadow-lg shadow-primary/25 ring-2 ring-primary/20 shrink-0">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-pulse-slow" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-base sm:text-xl font-normal tracking-tight text-foreground truncate">
                    Hattrick <span className="hidden sm:inline">Lineup </span>Assistant
                  </h1>
                  <Badge variant="outline" className="text-[10px] uppercase font-normal tracking-wider px-1.5 sm:px-2 py-0.5 bg-primary/10 text-primary border-primary/20 shrink-0">
                    Pro
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground font-normal flex items-center gap-1.5 mt-0.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
                  <span className="truncate">{teamName || t.mySquad}</span> • <span className="font-normal font-mono text-foreground">{players.length}</span> {t.players}
                </p>
              </div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1.5 sm:gap-2 shrink-0"
            >
              <ImportDialog />
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExport} 
                disabled={players.length === 0} 
                className="h-9 px-2.5 sm:px-3 border-border/80 hover:bg-primary/10 hover:text-primary hover:border-primary/40 transition-all text-xs sm:text-sm font-normal"
                title={t.exportData}
                aria-label={t.exportData}
                suppressHydrationWarning
              >
                <Download className="w-4 h-4 sm:mr-2" aria-hidden="true" />
                <span className="hidden sm:inline">{t.exportData}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="h-9 px-2.5 sm:px-3 border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all text-xs sm:text-sm font-normal"
                title={t.buyMeACoffee}
                aria-label={t.buyMeACoffee}
              >
                <a
                  href="https://www.paypal.me/rberet"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Coffee className="w-4 h-4 sm:mr-1.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.buyMeACoffee}</span>
                </a>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-2.5 sm:px-3 border-border/80 hover:bg-primary/10 hover:border-primary/40 transition-all text-xs sm:text-sm flex items-center gap-2 font-normal"
                    title={t.selectLanguage}
                    aria-label={t.selectLanguage}
                    suppressHydrationWarning
                  >
                    <Image
                      src={LOCALES[isMounted ? locale : 'en']?.flagUrl}
                      alt={LOCALES[isMounted ? locale : 'en']?.label || ''}
                      width={18}
                      height={12}
                      className="w-4.5 h-3 object-cover rounded-xs border border-black/10 shrink-0"
                    />
                    <span className="hidden sm:inline">
                      {LOCALES[isMounted ? locale : 'en']?.label}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40 p-1">
                  {(Object.keys(LOCALES) as Locale[]).map((locKey) => {
                    const item = LOCALES[locKey];
                    const isSelected = (isMounted ? locale : 'en') === locKey;
                    return (
                      <DropdownMenuItem
                        key={locKey}
                        onClick={() => setLocale(locKey)}
                        className={`flex items-center gap-2.5 px-2.5 py-2 text-xs cursor-pointer rounded-lg font-normal ${
                          isSelected ? 'bg-primary/10 text-primary' : ''
                        }`}
                      >
                        <Image
                          src={item.flagUrl}
                          alt={item.label}
                          width={18}
                          height={12}
                          className="w-4.5 h-3 object-cover rounded-xs border border-black/10 shrink-0"
                        />
                        <span>{item.label}</span>
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-2.5 sm:px-3 border-border/80 hover:bg-primary/10 hover:border-primary/40 transition-all text-xs sm:text-sm flex items-center gap-1.5 font-normal"
                    title={t.themeLabel}
                    aria-label={t.themeLabel}
                    suppressHydrationWarning
                  >
                    {(!isMounted || theme === 'system') && <Monitor className="w-4 h-4 text-muted-foreground" aria-hidden="true" />}
                    {isMounted && theme === 'light' && <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />}
                    {isMounted && theme === 'dark' && <Moon className="w-4 h-4 text-indigo-400" aria-hidden="true" />}
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36 p-1">
                  <DropdownMenuItem
                    onClick={() => setTheme('light')}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-xs cursor-pointer rounded-lg font-normal ${
                      isMounted && theme === 'light' ? 'bg-primary/10 text-primary' : ''
                    }`}
                  >
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span>{t.themeLight}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setTheme('dark')}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-xs cursor-pointer rounded-lg font-normal ${
                      isMounted && theme === 'dark' ? 'bg-primary/10 text-primary' : ''
                    }`}
                  >
                    <Moon className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
                    <span>{t.themeDark}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setTheme('system')}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-xs cursor-pointer rounded-lg font-normal ${
                      isMounted && theme === 'system' ? 'bg-primary/10 text-primary' : ''
                    }`}
                  >
                    <Monitor className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                    <span>{t.themeSystem}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="ghost" size="icon" asChild className="h-9 w-9 rounded-full hover:bg-muted font-normal">
                <a
                  href="https://github.com/rberet/hattrick-lineup"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open the Hattrick Lineup repository on GitHub"
                >
                  <GitFork className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" aria-hidden="true" />
                </a>
              </Button>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 max-w-7xl w-full focus:outline-none">
        <Tabs defaultValue="lineup" className="w-full">
          <div className="flex justify-center w-full overflow-x-auto pb-1 mb-6 sm:mb-8 no-scrollbar">
            <TabsList className="flex w-full min-w-[500px] max-w-5xl grid-cols-5 p-1.5 bg-muted/60 backdrop-blur-md rounded-2xl border border-border/50 shadow-inner">
              <TabsTrigger 
                value="lineup" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <Layout className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t.lineupBuilder}</span>
              </TabsTrigger>
              <TabsTrigger 
                value="players" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t.playersTab} ({players.length})</span>
              </TabsTrigger>
              <TabsTrigger 
                value="worst" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <UserMinus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{t.audit}</span>
                <span className="hidden sm:inline">{t.squadAudit}</span>
              </TabsTrigger>
              <TabsTrigger 
                value="training" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <Dumbbell className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t.trainingTab}</span>
              </TabsTrigger>
              <TabsTrigger 
                value="staff" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <UserCog className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t.staffTab}</span>
              </TabsTrigger>
              <TabsTrigger 
                value="youth" 
                className="flex-1 rounded-xl py-2 sm:py-2.5 px-2 sm:px-4 text-xs sm:text-sm font-normal data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
              >
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t.youthTab}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="lineup" className="m-0 focus-visible:outline-none w-full">
            <LineupManager />
          </TabsContent>
          <TabsContent value="players" className="m-0 focus-visible:outline-none w-full">
            <PlayerList />
          </TabsContent>
          <TabsContent value="worst" className="m-0 focus-visible:outline-none w-full">
            <WorstPlayers />
          </TabsContent>
          <TabsContent value="training" className="m-0 focus-visible:outline-none w-full">
            <TrainingAdvisor />
          </TabsContent>
          <TabsContent value="staff" className="m-0 focus-visible:outline-none w-full">
            <StaffAdvisor />
          </TabsContent>
          <TabsContent value="youth" className="m-0 focus-visible:outline-none w-full">
            <YouthAcademy />
          </TabsContent>
        </Tabs>
      </main>

      {children}

      {/* Footer */}
      <footer className="border-t border-border/40 py-8 mt-auto bg-card/60 backdrop-blur-md w-full">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 text-center text-xs text-muted-foreground max-w-7xl space-y-2.5">
          <div className="flex items-center justify-center gap-2 font-normal text-foreground">
            <Trophy className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>{t.footerTitle}</span>
          </div>
          <p className="text-muted-foreground font-normal">
            {t.footerSubtitle}
          </p>
          <div className="pt-2.5 border-t border-border/30 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs font-normal text-muted-foreground">
            <span>
              {t.footerCreatedBy}{' '}
              <a
                href="https://rberet.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors underline decoration-border/60 underline-offset-4 font-normal"
              >
                Adi Glibanović - Redberet
              </a>
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span>
              <a
                href="https://ariona.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors underline decoration-border/60 underline-offset-4 font-normal"
              >
                Ariona RB
              </a>
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span className="font-normal">2026 - Lukavac, Bosnia and Herzegovina</span>
            <span className="text-muted-foreground/40">·</span>
            <a
              href="mailto:rberet@rberet.com"
              className="text-primary hover:underline transition-colors font-mono font-normal"
            >
              rberet@rberet.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
