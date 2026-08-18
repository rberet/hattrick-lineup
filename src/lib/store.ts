import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Player, Lineup, LineupPlayer, TacticType } from '@/types/hattrick';
import type { TrainingPlan } from '@/lib/training';
import type { HiredStaff } from '@/lib/staff';
import { v4 as uuidv4 } from 'uuid';
import type { Locale } from '@/lib/i18n';

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppState {
  players: Player[];
  lineups: Lineup[];
  trainingPlans: TrainingPlan[];
  hiredStaff: HiredStaff[];
  clubCash: number | null;
  currentLineupId: string | null;
  teamName: string;
  locale: Locale;
  theme: ThemeMode;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  
  // Player actions
  setPlayers: (players: Player[]) => void;
  addPlayer: (player: Player) => void;
  updatePlayer: (id: string, updates: Partial<Player>) => void;
  removePlayer: (id: string) => void;
  clearPlayers: () => void;
  
  // Lineup actions
  createLineup: (name: string, formation: string) => string;
  updateLineup: (id: string, updates: Partial<Lineup>) => void;
  deleteLineup: (id: string) => void;
  setCurrentLineup: (id: string | null) => void;
  
  // Training plan actions
  addTrainingPlan: (plan: TrainingPlan) => void;
  updateTrainingPlan: (id: string, updates: Partial<TrainingPlan>) => void;
  removeTrainingPlan: (id: string) => void;
  clearTrainingPlans: () => void;
  
  // Staff actions
  hireStaff: (staff: HiredStaff) => void;
  removeStaff: (id: string) => void;
  clearStaff: () => void;
  setClubCash: (cash: number | null) => void;
  
  // Lineup player actions
  setLineupPlayer: (lineupId: string, lineupPlayer: LineupPlayer) => void;
  setLineupPlayers: (lineupId: string, lineupPlayers: LineupPlayer[]) => void;
  removeLineupPlayer: (lineupId: string, position: string) => void;
  clearLineupPlayers: (lineupId: string) => void;
  setLineupTactic: (lineupId: string, tactic: TacticType) => void;
  setLineupCaptain: (lineupId: string, playerId: string | undefined) => void;
  setLineupSetPiecesTaker: (lineupId: string, playerId: string | undefined) => void;
  
  // Team actions
  setTeamName: (name: string) => void;
  
  // Import/Export
  importData: (data: { players?: Player[]; lineups?: Lineup[]; teamName?: string }) => void;
  exportData: () => { players: Player[]; lineups: Lineup[]; teamName: string };
}

function pruneLineupReferences(lineups: Lineup[], players: Player[]): Lineup[] {
  const playerIds = new Set(players.map((player) => player.id));

  return lineups.map((lineup) => {
    const lineupPlayers = lineup.players.filter((lineupPlayer) =>
      playerIds.has(lineupPlayer.playerId)
    );
    const lineupPlayerIds = new Set(lineupPlayers.map((lineupPlayer) => lineupPlayer.playerId));

    return {
      ...lineup,
      players: lineupPlayers,
      captain: lineup.captain && lineupPlayerIds.has(lineup.captain) ? lineup.captain : undefined,
      setPiecesTaker:
        lineup.setPiecesTaker && lineupPlayerIds.has(lineup.setPiecesTaker)
          ? lineup.setPiecesTaker
          : undefined,
      penalties:
        lineup.penalties && lineupPlayerIds.has(lineup.penalties)
          ? lineup.penalties
          : undefined,
    };
  });
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      players: [],
      lineups: [],
      trainingPlans: [],
      hiredStaff: [],
      clubCash: null,
      currentLineupId: null,
      teamName: 'My Squad',
      locale: 'en',
      theme: 'system',
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
      
      // Player actions
      setPlayers: (players) => set((state) => {
        return {
          players,
          lineups: pruneLineupReferences(state.lineups, players),
        };
      }),
      
      addPlayer: (player) => set((state) => ({
        players: [...state.players, player],
      })),
      
      updatePlayer: (id, updates) => set((state) => ({
        players: state.players.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      })),
      
      removePlayer: (id) => set((state) => ({
        players: state.players.filter((p) => p.id !== id),
        trainingPlans: state.trainingPlans.filter((plan) => plan.playerId !== id),
        lineups: state.lineups.map((lineup) => ({
          ...lineup,
          players: lineup.players.filter((lp) => lp.playerId !== id),
          captain: lineup.captain === id ? undefined : lineup.captain,
          setPiecesTaker: lineup.setPiecesTaker === id ? undefined : lineup.setPiecesTaker,
          penalties: lineup.penalties === id ? undefined : lineup.penalties,
        })),
      })),
      
      clearPlayers: () => set((state) => ({
        players: [],
        trainingPlans: [],
        lineups: state.lineups.map((lineup) => ({
          ...lineup,
          players: [],
          captain: undefined,
          setPiecesTaker: undefined,
          penalties: undefined,
        })),
      })),
      
      // Lineup actions
      createLineup: (name, formation) => {
        const id = uuidv4();
        const lineup: Lineup = {
          id,
          name,
          formation,
          players: [],
          tacticType: 'normal',
          tacticSkill: 0,
          createdAt: new Date(),
        };
        set((state) => ({
          lineups: [...state.lineups, lineup],
          currentLineupId: id,
        }));
        return id;
      },
      
      updateLineup: (id, updates) => set((state) => ({
        lineups: state.lineups.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      })),
      
      deleteLineup: (id) => set((state) => ({
        lineups: state.lineups.filter((l) => l.id !== id),
        currentLineupId: state.currentLineupId === id ? null : state.currentLineupId,
      })),
      
      setCurrentLineup: (id) => set({ currentLineupId: id }),
      
      // Lineup player actions
      setLineupPlayer: (lineupId, lineupPlayer) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          
          // Remove player from any other position first
          const filteredPlayers = lineup.players.filter(
            (lp) => lp.position !== lineupPlayer.position && lp.playerId !== lineupPlayer.playerId
          );
          
          return {
            ...lineup,
            players: [...filteredPlayers, lineupPlayer],
          };
        }),
      })),
      
      setLineupPlayers: (lineupId, lineupPlayers) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return {
            ...lineup,
            players: lineupPlayers,
          };
        }),
      })),
      
      removeLineupPlayer: (lineupId, position) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return {
            ...lineup,
            players: lineup.players.filter((lp) => lp.position !== position),
          };
        }),
      })),
      
      clearLineupPlayers: (lineupId) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return {
            ...lineup,
            players: [],
            captain: undefined,
            setPiecesTaker: undefined,
            penalties: undefined,
          };
        }),
      })),
      
      setLineupTactic: (lineupId, tactic) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return { ...lineup, tacticType: tactic };
        }),
      })),
      
      setLineupCaptain: (lineupId, playerId) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return { ...lineup, captain: playerId };
        }),
      })),
      
      setLineupSetPiecesTaker: (lineupId, playerId) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          return { ...lineup, setPiecesTaker: playerId };
        }),
      })),
      
      // Training plan actions
      addTrainingPlan: (plan) => set((state) => ({
        trainingPlans: [
          ...state.trainingPlans.filter(
            (existing) => !(existing.playerId === plan.playerId && existing.skill === plan.skill)
          ),
          plan,
        ],
      })),
      
      updateTrainingPlan: (id, updates) => set((state) => ({
        trainingPlans: state.trainingPlans.map((plan) =>
          plan.id === id ? { ...plan, ...updates } : plan
        ),
      })),
      
      removeTrainingPlan: (id) => set((state) => ({
        trainingPlans: state.trainingPlans.filter((plan) => plan.id !== id),
      })),
      
      clearTrainingPlans: () => set({ trainingPlans: [] }),
      
      // Staff actions
      hireStaff: (staff) => set((state) => ({
        hiredStaff: [...state.hiredStaff, staff],
      })),
      
      removeStaff: (id) => set((state) => ({
        hiredStaff: state.hiredStaff.filter((s) => s.id !== id),
      })),
      
      clearStaff: () => set({ hiredStaff: [] }),
      
      setClubCash: (cash) => set({ clubCash: cash }),
      
      // Team actions
      setTeamName: (name) => set({ teamName: name }),
      
      // Import/Export
      importData: (data) => set((state) => {
        const players = data.players ?? state.players;
        const lineups = data.lineups ?? state.lineups;
        const playerIds = new Set(players.map((player) => player.id));

        return {
          players,
          lineups: pruneLineupReferences(lineups, players),
          trainingPlans: state.trainingPlans.filter((plan) => playerIds.has(plan.playerId)),
          teamName: data.teamName ?? state.teamName,
        };
      }),
      
      exportData: () => {
        const state = get();
        return {
          players: state.players,
          lineups: state.lineups,
          teamName: state.teamName,
        };
      },
    }),
    {
      name: 'hattrick-lineup-storage',
      partialize: (state) => ({
        players: state.players,
        lineups: state.lineups,
        trainingPlans: state.trainingPlans,
        hiredStaff: state.hiredStaff,
        clubCash: state.clubCash,
        teamName: state.teamName,
        locale: state.locale,
        theme: state.theme,
      }),
    }
  )
);
