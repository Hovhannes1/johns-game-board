import type { CardId, Suit } from './cards';
import { ledSuitOf, legalCards } from './play';
import type {
  CompletedTrick,
  GameState,
  HandSummary,
  MatchResult,
  Phase,
  PlayerSeat,
  TrickPlay,
} from './types';

export interface PlayerView extends PlayerSeat {
  seat: number;
  handCount: number;
  /** Populated only for the seated viewer themselves. */
  hand: CardId[] | null;
  hasBid: boolean;
  /** Redacted (`null`) for other seats while simultaneous bidding is in progress. */
  bid: number | null;
  tricksWon: number;
  potentialBonus: number;
  score: number;
}

export interface GameView {
  version: number;
  status: 'playing' | 'finished';
  handNo: number;
  trickNo: number;
  dealer: number;
  currentSeat: number;
  viewerSeat: number | null;
  phase: Phase;
  canBid: boolean;
  players: PlayerView[];
  ledSuit: Suit | null;
  trick: {
    leader: number;
    plays: TrickPlay[];
  };
  lastTrick: CompletedTrick | null;
  legalCards: CardId[];
  history: HandSummary[];
  result: MatchResult | null;
}

export function getPublicView(state: GameState, viewerId: string | null): GameView {
  const idx = viewerId ? state.players.findIndex((p) => p.id === viewerId) : -1;
  const viewerSeat = idx >= 0 ? idx : null;
  const bidsRevealed = state.phase !== 'bidding' || state.status === 'finished';

  const players: PlayerView[] = state.players.map((p, seat) => {
    const rawBid = state.bids[seat] ?? null;
    return {
      id: p.id,
      name: p.name,
      seat,
      handCount: state.hands[seat]!.length,
      hand: viewerSeat === seat ? [...state.hands[seat]!] : null,
      hasBid: rawBid !== null,
      bid: bidsRevealed || viewerSeat === seat ? rawBid : null,
      tricksWon: state.tricksWon[seat]!,
      potentialBonus: state.potentialBonus[seat]!,
      score: state.scores[seat]!,
    };
  });

  const isViewerPlayTurn =
    state.status === 'playing' &&
    state.phase === 'playing' &&
    viewerSeat !== null &&
    viewerSeat === state.currentSeat;

  const canBid =
    state.status === 'playing' &&
    state.phase === 'bidding' &&
    viewerSeat !== null &&
    state.bids[viewerSeat] === null;

  return {
    version: state.version,
    status: state.status,
    handNo: state.handNo,
    trickNo: state.trickNo,
    dealer: state.dealer,
    currentSeat: state.currentSeat,
    viewerSeat,
    phase: state.phase,
    canBid,
    players,
    ledSuit: ledSuitOf(state.trick.plays),
    trick: {
      leader: state.trick.leader,
      plays: state.trick.plays.map((p) => ({ ...p })),
    },
    lastTrick: state.lastTrick
      ? { ...state.lastTrick, plays: state.lastTrick.plays.map((p) => ({ ...p })) }
      : null,
    legalCards: isViewerPlayTurn ? legalCards(state.hands[viewerSeat]!, state.trick.plays) : [],
    history: state.history.map((h) => ({
      ...h,
      bids: [...h.bids],
      tricksWon: [...h.tricksWon],
      baseDelta: [...h.baseDelta],
      bonusAwarded: [...h.bonusAwarded],
      delta: [...h.delta],
      totalsAfter: [...h.totalsAfter],
      finalTrick: {
        ...h.finalTrick,
        plays: h.finalTrick.plays.map((p) => ({ ...p })),
      },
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
