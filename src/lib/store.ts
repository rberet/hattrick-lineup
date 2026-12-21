import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Player,
  Lineup,
  LineupPlayer,
  TacticType,
  TeamRatings,
  MatchContext,
  DEFAULT_MATCH_CONTEXT,
} from '@/types/hattrick';
import type { TrainingBlock } from '@/lib/training';
import type { HiredStaff } from '@/lib/staff';
import type { YouthPlayer } from '@/lib/youth';
import type { MatchWeather } from '@/lib/weather';
import { DEFAULT_HOME_ADVANTAGE } from '@/lib/match-prediction';
import type { Locale } from '@/lib/i18n';

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppState {
  players: Player[];
  youthPlayers: YouthPlayer[];
  lineups: Lineup[];
  trainingSchedule: TrainingBlock[];
  hiredStaff: HiredStaff[];
  clubCash: number | null;
  opponentRatings: TeamRatings;
  opponentTactic: TacticType;
  opponentTacticLevel: number;
  homeAdvantage: number;
  matchWeather: MatchWeather;
  matchContext: MatchContext;
  currentLineupId: string | null;
  teamName: string;
  locale: Locale;
  theme: ThemeMode;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;

  // Youth Academy actions
  setYouthPlayers: (youthPlayers: YouthPlayer[]) => void;
  clearYouthPlayers: () => void;

  // Match Predictor & Context shared state
  setOpponentRatings: (ratings: TeamRatings) => void;
  setOpponentTactic: (tactic: TacticType) => void;
  setOpponentTacticLevel: (level: number) => void;
  setHomeAdvantage: (homeAdvantage: number) => void;
  setMatchWeather: (weather: MatchWeather) => void;
  setMatchContext: (updates: Partial<MatchContext>) => void;
  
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
  
  // Training schedule actions
  addTrainingBlock: (block: TrainingBlock) => void;
  updateTrainingBlock: (id: string, updates: Partial<TrainingBlock>) => void;
  removeTrainingBlock: (id: string) => void;
  clearTrainingSchedule: () => void;
  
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

/**
 * Keep only lineup players whose id is in `validPlayerIds`, and drop captain /
 * set-pieces / penalty references that no longer point at an on-field player.
 * Single source of truth for the "dangling reference" invariant.
 */
export function retainValidLineupReferences(
  lineup: Lineup,
  validPlayerIds: Set<string>
): Lineup {
  const players = lineup.players.filter((lineupPlayer) =>
    validPlayerIds.has(lineupPlayer.playerId)
  );
  const onFieldIds = new Set(players.map((lineupPlayer) => lineupPlayer.playerId));

  return {
    ...lineup,
    players,
    captain: lineup.captain && onFieldIds.has(lineup.captain) ? lineup.captain : undefined,
    setPiecesTaker:
      lineup.setPiecesTaker && onFieldIds.has(lineup.setPiecesTaker)
        ? lineup.setPiecesTaker
        : undefined,
    penalties: lineup.penalties && onFieldIds.has(lineup.penalties) ? lineup.penalties : undefined,
    reserves: lineup.reserves
      ? Object.fromEntries(
          Object.entries(lineup.reserves).filter(
            ([, playerId]) => playerId && validPlayerIds.has(playerId)
          )
        )
      : undefined,
  };
}

function pruneLineupReferences(lineups: Lineup[], players: Player[]): Lineup[] {
  const playerIds = new Set(players.map((player) => player.id));
  return lineups.map((lineup) => retainValidLineupReferences(lineup, playerIds));
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      players: [],
      youthPlayers: [],
      lineups: [],
      trainingSchedule: [],
      hiredStaff: [],
      clubCash: null,
      opponentRatings: {
        midfield: 10,
        rightDefense: 8,
        centralDefense: 10,
        leftDefense: 8,
        rightAttack: 7,
        centralAttack: 9,
        leftAttack: 7,
      },
      opponentTactic: 'normal',
      opponentTacticLevel: 10,
      homeAdvantage: DEFAULT_HOME_ADVANTAGE,
      matchWeather: 'partlyCloudy',
      matchContext: { ...DEFAULT_MATCH_CONTEXT },
      currentLineupId: null,
      teamName: 'My Squad',
      locale: 'en',
      theme: 'system',
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
      setYouthPlayers: (youthPlayers) => set({ youthPlayers }),
      clearYouthPlayers: () => set({ youthPlayers: [] }),
      setOpponentRatings: (opponentRatings) => set({ opponentRatings }),
      setOpponentTactic: (opponentTactic) => set({ opponentTactic }),
      setOpponentTacticLevel: (opponentTacticLevel) => set({ opponentTacticLevel }),
      setHomeAdvantage: (homeAdvantage) => set({ homeAdvantage }),
      setMatchWeather: (matchWeather) => set({ matchWeather }),
      setMatchContext: (updates) =>
        set((state) => ({
          matchContext: { ...state.matchContext, ...updates },
        })),
      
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
      
      removePlayer: (id) => set((state) => {
        const players = state.players.filter((p) => p.id !== id);
        const playerIds = new Set(players.map((p) => p.id));
        return {
          players,
          lineups: state.lineups.map((lineup) => retainValidLineupReferences(lineup, playerIds)),
        };
      }),
      
      clearPlayers: () => set((state) => ({
        players: [],
        lineups: state.lineups.map((lineup) => retainValidLineupReferences(lineup, new Set())),
      })),
      
      // Lineup actions
      createLineup: (name, formation) => {
        const id = crypto.randomUUID();
        const lineup: Lineup = {
          id,
          name,
          formation,
          players: [],
          tacticType: 'normal',
          tacticSkill: 0,
          createdAt: new Date().toISOString(),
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
          const newPlayers = [...filteredPlayers, lineupPlayer];
          const onFieldIds = new Set(newPlayers.map((lp) => lp.playerId));
          
          return {
            ...lineup,
            players: newPlayers,
            captain: lineup.captain && onFieldIds.has(lineup.captain) ? lineup.captain : undefined,
            setPiecesTaker:
              lineup.setPiecesTaker && onFieldIds.has(lineup.setPiecesTaker)
                ? lineup.setPiecesTaker
                : undefined,
            penalties:
              lineup.penalties && onFieldIds.has(lineup.penalties)
                ? lineup.penalties
                : undefined,
          };
        }),
      })),
      
      setLineupPlayers: (lineupId, lineupPlayers) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          const onFieldIds = new Set(lineupPlayers.map((lp) => lp.playerId));
          return {
            ...lineup,
            players: lineupPlayers,
            captain: lineup.captain && onFieldIds.has(lineup.captain) ? lineup.captain : undefined,
            setPiecesTaker:
              lineup.setPiecesTaker && onFieldIds.has(lineup.setPiecesTaker)
                ? lineup.setPiecesTaker
                : undefined,
            penalties:
              lineup.penalties && onFieldIds.has(lineup.penalties)
                ? lineup.penalties
                : undefined,
          };
        }),
      })),
      
      removeLineupPlayer: (lineupId, position) => set((state) => ({
        lineups: state.lineups.map((lineup) => {
          if (lineup.id !== lineupId) return lineup;
          const remainingPlayers = lineup.players.filter((lp) => lp.position !== position);
          const onFieldIds = new Set(remainingPlayers.map((lp) => lp.playerId));
          return {
            ...lineup,
            players: remainingPlayers,
            captain: lineup.captain && onFieldIds.has(lineup.captain) ? lineup.captain : undefined,
            setPiecesTaker:
              lineup.setPiecesTaker && onFieldIds.has(lineup.setPiecesTaker)
                ? lineup.setPiecesTaker
                : undefined,
            penalties:
              lineup.penalties && onFieldIds.has(lineup.penalties)
                ? lineup.penalties
                : undefined,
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
      
      // Training schedule actions
      addTrainingBlock: (block) => set((state) => ({
        trainingSchedule: [
          ...state.trainingSchedule.filter((existing) => existing.typeKey !== block.typeKey),
          block,
        ],
      })),
      
      updateTrainingBlock: (id, updates) => set((state) => ({
        trainingSchedule: state.trainingSchedule.map((block) =>
          block.id === id ? { ...block, ...updates } : block
        ),
      })),
      
      removeTrainingBlock: (id) => set((state) => ({
        trainingSchedule: state.trainingSchedule.filter((block) => block.id !== id),
      })),
      
      clearTrainingSchedule: () => set({ trainingSchedule: [] }),
      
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

        return {
          players,
          lineups: pruneLineupReferences(lineups, players),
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
        youthPlayers: state.youthPlayers,
        lineups: state.lineups,
        trainingSchedule: state.trainingSchedule,
        hiredStaff: state.hiredStaff,
        clubCash: state.clubCash,
        opponentRatings: state.opponentRatings,
        opponentTactic: state.opponentTactic,
        opponentTacticLevel: state.opponentTacticLevel,
        homeAdvantage: state.homeAdvantage,
        matchWeather: state.matchWeather,
        matchContext: state.matchContext,
        teamName: state.teamName,
        locale: state.locale,
        theme: state.theme,
      }),
    }
  )
);
