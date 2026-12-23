import type { CardId } from './cards';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const CARDS_PER_HAND = 9;

export const GAME_LENGTHS = ['super-short', 'short', 'standard', 'long'] as const;
export type GameLength = (typeof GAME_LENGTHS)[number];

export const POINT_LIMITS: Record<Exclude<GameLength, 'super-short'>, number> = {
  short: 10,
  standard: 15,
  long: 20,
};

export type FinishMethod = 'matchingHand' | 'emptyHand';

export interface PlayerSeat {
  id: string;
  name: string;
}

export interface GameOptions {
  gameLength?: GameLength;
}

export interface GameConfig {
  players: PlayerSeat[];
  startingPlayerIndex?: number;
  options?: GameOptions;
}

export interface HandSummary {
  handNo: number;
  finisherSeat: number;
  finishMethod: FinishMethod;
  finalCards: CardId[];
  delta: number[];
  totalsAfter: number[];
}

export type ActionIntent = { type: 'PLAY'; cards: CardId[]; pickup?: CardId } | { type: 'PASS' };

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
  gameLength: GameLength;
  players: PlayerSeat[];
  handNo: number;
  roundNo: number;
  handStarter: number;
  turnSeq: number;
  currentSeat: number;
  hands: CardId[][];
  middle: CardId[];
  lastPlaySeat: number | null;
  scores: number[];
  history: HandSummary[];
  log: LogEntry[];
  result: MatchResult | null;
}

export function nextSeat(seat: number, count: number): number {
  return (seat + 1) % count;
}
