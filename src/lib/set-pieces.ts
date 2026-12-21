import type { LineupPlayer, Player } from '@/types/hattrick';

/**
 * Official Hattrick Captain, Set Pieces Taker, and Indirect Set Pieces (ISP) formulas.
 *
 * Sources (wiki.hattrick.org):
 * - Captain selection heuristic: Experience * 3 + Leadership * 2
 * - Exact Team Experience:
 *     ((sum(11 players' exp) + captain's exp) / 12) * (1 - (7 - captain's leadership) / 20)
 * - Indirect Set Pieces Attack:
 *     0.5 * avg(outfield Scoring) + 0.3 * avg(outfield Set Pieces) + 0.09 * taker Set Pieces
 * - Indirect Set Pieces Defense:
 *     0.4 * avg(outfield Defending) + 0.3 * avg(outfield Set Pieces)
 *     + 0.1 * GK Set Pieces + 0.08 * GK Goalkeeping
 */

export interface CaptainCandidate {
  player: Player;
  score: number;
  teamExperience: number;
}

export interface SetPiecesCandidate {
  player: Player;
  /** Direct free kick & corner effectiveness */
  directScore: number;
  /**
   * Official Hattrick Penalty shootout effectiveness (HO! / Schum):
   * (1.5 * Experience + 0.7 * Set Pieces + 0.3 * Scoring) * (1.1 if Technical)
   */
  penaltyScore: number;
}

export interface IndirectSetPiecesRatings {
  attack: number;
  defense: number;
}

export function calculateCaptainScore(player: Player): number {
  return player.experience * 3 + player.leadership * 2;
}

/**
 * Official Hattrick Team Experience formula for a given 11-player (or partial) lineup
 * and selected captain.
 */
export function calculateTeamExperience(onFieldPlayers: Player[], captain?: Player): number {
  if (onFieldPlayers.length === 0) return 0;
  const activeCaptain = captain ?? rankCaptainCandidates(onFieldPlayers)[0]?.player;
  if (!activeCaptain) return 0;

  const expSum = onFieldPlayers.reduce((sum, p) => sum + p.experience, 0);
  const avgExpWithCaptain = (expSum + activeCaptain.experience) / (onFieldPlayers.length + 1);
  const leadershipFactor = 1 - (7 - activeCaptain.leadership) / 20;

  return Math.max(0, Math.round(avgExpWithCaptain * leadershipFactor * 100) / 100);
}

export function rankCaptainCandidates(onFieldPlayers: Player[]): CaptainCandidate[] {
  return onFieldPlayers
    .map((player) => ({
      player,
      score: calculateCaptainScore(player),
      teamExperience: 0,
    }))
    .sort((a, b) => b.score - a.score || b.player.leadership - a.player.leadership)
    .map((entry) => ({
      ...entry,
      teamExperience: calculateTeamExperience(onFieldPlayers, entry.player),
    }));
}

export function rankSetPiecesCandidates(onFieldPlayers: Player[]): SetPiecesCandidate[] {
  return onFieldPlayers
    .map((player) => {
      const sp = player.skills.setPieces;
      const directScore = Math.round((sp + player.experience * 0.25) * 100) / 100;
      const rawPenalty = player.experience * 1.5 + sp * 0.7 + player.skills.scoring * 0.3;
      const penaltyWithSpec = player.specialty === 'technical' ? rawPenalty * 1.1 : rawPenalty;
      const penaltyScore = Math.round(penaltyWithSpec * 100) / 100;
      return { player, directScore, penaltyScore };
    })
    .sort((a, b) => b.directScore - a.directScore || b.penaltyScore - a.penaltyScore);
}

/**
 * Calculate official Hattrick Indirect Set Pieces (ISP) Attack and Defense ratings.
 */
export function calculateIndirectSetPieces(
  players: Player[],
  lineup: LineupPlayer[],
  setPiecesTakerId?: string
): IndirectSetPiecesRatings {
  const byId = new Map(players.map((p) => [p.id, p]));
  const activeEntries = lineup
    .map((lp) => ({ lp, player: byId.get(lp.playerId) }))
    .filter(
      (entry): entry is { lp: LineupPlayer; player: Player } =>
        Boolean(entry.player) && entry.player!.injuryLevel <= 0 && entry.player!.cards < 2
    );

  if (activeEntries.length === 0) return { attack: 0, defense: 0 };

  const keeper = activeEntries.find((e) => e.lp.position === 'keeper')?.player;
  const outfield = activeEntries.filter((e) => e.lp.position !== 'keeper').map((e) => e.player);

  const avg = (values: number[]) =>
    values.length > 0 ? values.reduce((s, v) => s + v, 0) / values.length : 0;

  const avgScoring = avg(outfield.map((p) => p.skills.scoring));
  const avgDefending = avg(outfield.map((p) => p.skills.defending));
  const avgSetPieces = avg(outfield.map((p) => p.skills.setPieces));

  const onFieldPlayers = activeEntries.map((e) => e.player);
  const taker =
    (setPiecesTakerId ? onFieldPlayers.find((p) => p.id === setPiecesTakerId) : undefined) ??
    rankSetPiecesCandidates(onFieldPlayers)[0]?.player;

  const takerSP = taker?.skills.setPieces ?? 0;
  const gkSP = keeper?.skills.setPieces ?? 0;
  const gkKeeper = keeper?.skills.keeper ?? 0;

  const attack = 0.5 * avgScoring + 0.3 * avgSetPieces + 0.09 * takerSP;
  const defense = 0.4 * avgDefending + 0.3 * avgSetPieces + 0.1 * gkSP + 0.08 * gkKeeper;

  return {
    attack: Math.round(attack * 10) / 10,
    defense: Math.round(defense * 10) / 10,
  };
}
