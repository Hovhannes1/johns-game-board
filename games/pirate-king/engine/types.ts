import type { CardId } from './cards';

export const TOTAL_HANDS = 10;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export type ScaryMaryMode = 'pirate' | 'escape';
export type Phase = 'bidding' | 'playing';

export interface PlayerSeat {
  id: string;
  name: string;
}

export interface GameConfig {
  players: PlayerSeat[];
  startingPlayerIndex?: number;
}

export interface TrickPlay {
  seat: number;
  card: CardId;
  scaryMaryAs?: ScaryMaryMode;
}

export interface CompletedTrick {
  trickNo: number;
  leader: number;
  winner: number;
  bonus: number;
  plays: TrickPlay[];
}

export interface HandSummary {
  handNo: number;
  dealer: number;
  bids: number[];
  tricksWon: number[];
  baseDelta: number[];
  bonusAwarded: number[];
  delta: number[];
  totalsAfter: number[];
  finalTrick: CompletedTrick;
}

export type ActionIntent =
  { type: 'BID'; bid: number } | { type: 'PLAY'; card: CardId; scaryMaryAs?: ScaryMaryMode };

export type GameAction = ActionIntent & { playerId: string };

export interface LogEntry {
  version: number;
  playerId: string;
  seat: number;
  action: ActionIntent;
}

export interface Standing {
  seat: number;
  playerId: string;
  points: number;
  rank: number;
  winner: boolean;
}

export interface MatchResult {
  reason: 'targetReached';
  winners: string[];
  standings: Standing[];
}

export interface GameState {
  version: number;
  status: 'playing' | 'finished';
  seed: string;
  players: PlayerSeat[];
  handNo: number;
  dealer: number;
  turnSeq: number;
  currentSeat: number;
  phase: Phase;
  hands: CardId[][];
  bids: (number | null)[];
  tricksWon: number[];
  potentialBonus: number[];
  trickNo: number;
  trick: {
    leader: number;
    plays: TrickPlay[];
  };
  lastTrick: CompletedTrick | null;
  scores: number[];
  history: HandSummary[];
  log: LogEntry[];
  result: MatchResult | null;
}

export function nextSeat(seat: number, count: number): number {
  return (seat + 1) % count;
}
