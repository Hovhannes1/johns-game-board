import type { CardId } from './cards';
import { setValue } from './cards';
import { canPlayMatchingHand, legalPlaySets } from './play';
import type { GameLength, GameState, HandSummary, MatchResult, PlayerSeat } from './types';

export interface PlayerView extends PlayerSeat {
  seat: number;
  handCount: number;
  /** Populated only for the seated viewer themselves. */
  hand: CardId[] | null;
  score: number;
}

export interface GameView {
  version: number;
  status: 'playing' | 'finished';
  gameLength: GameLength;
  handNo: number;
  roundNo: number;
  handStarter: number;
  currentSeat: number;
  viewerSeat: number | null;
  players: PlayerView[];
  middle: CardId[];
  middleValue: number;
  lastPlaySeat: number | null;
  canPlayMatchingHand: boolean;
  hasLegalPlay: boolean;
  history: HandSummary[];
  result: MatchResult | null;
}

export function getPublicView(state: GameState, viewerId: string | null): GameView {
  const idx = viewerId ? state.players.findIndex((p) => p.id === viewerId) : -1;
  const viewerSeat = idx >= 0 ? idx : null;

  const players: PlayerView[] = state.players.map((p, seat) => ({
    id: p.id,
    name: p.name,
    seat,
    handCount: state.hands[seat]!.length,
    hand: viewerSeat === seat ? [...state.hands[seat]!] : null,
    score: state.scores[seat]!,
  }));

  const isViewerTurn =
    state.status === 'playing' && viewerSeat !== null && viewerSeat === state.currentSeat;
  const viewerHand = viewerSeat !== null ? state.hands[viewerSeat]! : [];

  return {
    version: state.version,
    status: state.status,
    gameLength: state.gameLength,
    handNo: state.handNo,
    roundNo: state.roundNo,
    handStarter: state.handStarter,
    currentSeat: state.currentSeat,
    viewerSeat,
    players,
    middle: [...state.middle],
    middleValue: setValue(state.middle),
    lastPlaySeat: state.lastPlaySeat,
    canPlayMatchingHand: isViewerTurn && canPlayMatchingHand(viewerHand, state.middle),
    hasLegalPlay: isViewerTurn && legalPlaySets(viewerHand, state.middle).length > 0,
    history: state.history.map((h) => ({
      ...h,
      finalCards: [...h.finalCards],
      delta: [...h.delta],
      totalsAfter: [...h.totalsAfter],
    })),
    result: state.result
      ? {
          reason: state.result.reason,
          winners: [...state.result.winners],
          standings: state.result.standings.map((s) => ({ ...s })),
        }
      : null,
  };
}
