import type { PlayerSeat, Standing } from './types';

export interface SeatHandScore {
  baseDelta: number;
  bonusAwarded: number;
  delta: number;
}

/**
 * Scores one player's hand:
 * - Bid 0: +10 × handNo if 0 tricks won, else -10 × handNo (regardless of tricks taken).
 * - Bid > 0 and exact: +20 × tricksWon + bonus points earned on tricks won.
 * - Bid > 0 and missed: -10 × |tricksWon - bid| and 0 bonus points.
 */
export function scoreSeatHand(
  handNo: number,
  bid: number,
  tricksWon: number,
  potentialBonus: number,
): SeatHandScore {
  if (bid === 0) {
    const baseDelta = tricksWon === 0 ? 10 * handNo : -10 * handNo;
    return { baseDelta, bonusAwarded: 0, delta: baseDelta };
  }
  if (tricksWon === bid) {
    const baseDelta = 20 * tricksWon;
    return { baseDelta, bonusAwarded: potentialBonus, delta: baseDelta + potentialBonus };
  }
  const baseDelta = -10 * Math.abs(tricksWon - bid);
  return { baseDelta, bonusAwarded: 0, delta: baseDelta };
}

export function computeStandings(
  players: readonly PlayerSeat[],
  scores: readonly number[],
): Standing[] {
  const indexed = players.map((p, seat) => ({ seat, playerId: p.id, points: scores[seat]! }));
  indexed.sort((a, b) => b.points - a.points || a.seat - b.seat);
  const topScore = indexed[0]!.points;
  let currentRank = 1;
  return indexed.map((entry, idx) => {
    if (idx > 0 && entry.points < indexed[idx - 1]!.points) {
      currentRank = idx + 1;
    }
    return {
      seat: entry.seat,
      playerId: entry.playerId,
      points: entry.points,
      rank: currentRank,
      winner: entry.points === topScore,
    };
  });
}
