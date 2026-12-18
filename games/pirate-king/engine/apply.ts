import type { ApplyResult } from './errors';
import { err } from './errors';
import { legalCards, resolveTrick } from './play';
import { computeStandings, scoreSeatHand } from './scoring';
import { dealHandCards } from './setup';
import type {
  ActionIntent,
  CompletedTrick,
  GameAction,
  GameState,
  HandSummary,
  TrickPlay,
} from './types';
import { TOTAL_HANDS, nextSeat } from './types';

function firstUnbidSeat(bids: readonly (number | null)[], startSeat: number): number {
  const n = bids.length;
  for (let i = 0; i < n; i++) {
    const s = (startSeat + i) % n;
    if (bids[s] === null) return s;
  }
  return startSeat;
}

export function applyAction(state: GameState, action: GameAction): ApplyResult<GameState> {
  if (state.status === 'finished') return err('GAME_FINISHED');

  const n = state.players.length;
  const seat = state.players.findIndex((p) => p.id === action.playerId);
  if (seat < 0) return err('UNKNOWN_PLAYER');

  if (action.type === 'BID') {
    if (state.phase !== 'bidding') return err('WRONG_PHASE');
    if (state.bids[seat] !== null) return err('ALREADY_BID');
    if (!Number.isInteger(action.bid) || action.bid < 0 || action.bid > state.handNo) {
      return err('INVALID_BID');
    }

    const nextBids = [...state.bids];
    nextBids[seat] = action.bid;
    const intent: ActionIntent = { type: 'BID', bid: action.bid };
    const nextLog = [
      ...state.log,
      { version: state.version, playerId: action.playerId, seat, action: intent },
    ];
    const leader = nextSeat(state.dealer, n);
    const allBid = nextBids.every((b) => b !== null);

    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        phase: allBid ? 'playing' : 'bidding',
        currentSeat: allBid ? leader : firstUnbidSeat(nextBids, leader),
        bids: nextBids,
        log: nextLog,
      },
    };
  }

  // PLAY
  if (state.phase !== 'playing') return err('WRONG_PHASE');
  if (seat !== state.currentSeat) return err('NOT_YOUR_TURN');

  const hand = state.hands[seat]!;
  if (!hand.includes(action.card)) return err('CARD_NOT_IN_HAND');

  if (action.card === 'SM') {
    if (action.scaryMaryAs !== 'pirate' && action.scaryMaryAs !== 'escape') {
      return err('SCARY_MARY_MODE_REQUIRED');
    }
  } else if (action.scaryMaryAs !== undefined) {
    return err('INVALID_SCARY_MARY_MODE');
  }

  const legal = legalCards(hand, state.trick.plays);
  if (!legal.includes(action.card)) return err('MUST_FOLLOW_SUIT');

  const intent: ActionIntent =
    action.card === 'SM'
      ? { type: 'PLAY', card: action.card, scaryMaryAs: action.scaryMaryAs! }
      : { type: 'PLAY', card: action.card };

  const play: TrickPlay =
    action.card === 'SM'
      ? { seat, card: action.card, scaryMaryAs: action.scaryMaryAs! }
      : { seat, card: action.card };

  const nextHands = state.hands.map((h, s) =>
    s === seat ? h.filter((c) => c !== action.card) : h,
  );
  const nextPlays = [...state.trick.plays, play];
  const nextLog = [
    ...state.log,
    { version: state.version, playerId: action.playerId, seat, action: intent },
  ];

  // Trick still in progress
  if (nextPlays.length < n) {
    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        currentSeat: nextSeat(seat, n),
        hands: nextHands,
        trick: {
          leader: state.trick.leader,
          plays: nextPlays,
        },
        log: nextLog,
      },
    };
  }

  // Trick completed
  const { winner, bonus } = resolveTrick(nextPlays);
  const completedTrick: CompletedTrick = {
    trickNo: state.trickNo,
    leader: state.trick.leader,
    winner,
    bonus,
    plays: nextPlays,
  };

  const nextTricksWon = state.tricksWon.map((w, s) => (s === winner ? w + 1 : w));
  const nextPotentialBonus = state.potentialBonus.map((b, s) => (s === winner ? b + bonus : b));

  // More tricks remain in the current hand
  if (state.trickNo < state.handNo) {
    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        currentSeat: winner,
        hands: nextHands,
        tricksWon: nextTricksWon,
        potentialBonus: nextPotentialBonus,
        trickNo: state.trickNo + 1,
        trick: {
          leader: winner,
          plays: [],
        },
        lastTrick: completedTrick,
        log: nextLog,
      },
    };
  }

  // Hand completed -> score the hand
  const finalizedBids = state.bids.map((b) => b ?? 0);
  const seatScores = finalizedBids.map((b, s) =>
    scoreSeatHand(state.handNo, b, nextTricksWon[s]!, nextPotentialBonus[s]!),
  );
  const baseDelta = seatScores.map((x) => x.baseDelta);
  const bonusAwarded = seatScores.map((x) => x.bonusAwarded);
  const delta = seatScores.map((x) => x.delta);
  const totalsAfter = state.scores.map((prev, s) => prev + delta[s]!);

  const summary: HandSummary = {
    handNo: state.handNo,
    dealer: state.dealer,
    bids: finalizedBids,
    tricksWon: nextTricksWon,
    baseDelta,
    bonusAwarded,
    delta,
    totalsAfter,
    finalTrick: completedTrick,
  };
  const nextHistory = [...state.history, summary];

  // Match ends after Hand 10
  if (state.handNo >= TOTAL_HANDS) {
    const standings = computeStandings(state.players, totalsAfter);
    const winners = standings.filter((s) => s.winner).map((s) => s.playerId);
    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        status: 'finished',
        hands: nextHands,
        tricksWon: nextTricksWon,
        potentialBonus: nextPotentialBonus,
        trick: {
          leader: winner,
          plays: [],
        },
        lastTrick: completedTrick,
        scores: totalsAfter,
        history: nextHistory,
        log: nextLog,
        result: {
          reason: 'targetReached',
          winners,
          standings,
        },
      },
    };
  }

  // Deal next hand
  const nextHandNo = state.handNo + 1;
  const nextDealer = nextSeat(state.dealer, n);
  const nextLeader = nextSeat(nextDealer, n);

  return {
    ok: true,
    state: {
      ...state,
      version: state.version + 1,
      turnSeq: state.turnSeq + 1,
      handNo: nextHandNo,
      dealer: nextDealer,
      currentSeat: nextLeader,
      phase: 'bidding',
      hands: dealHandCards(state.seed, nextHandNo, n),
      bids: Array<number | null>(n).fill(null),
      tricksWon: Array<number>(n).fill(0),
      potentialBonus: Array<number>(n).fill(0),
      trickNo: 1,
      trick: {
        leader: nextLeader,
        plays: [],
      },
      lastTrick: completedTrick,
      scores: totalsAfter,
      history: nextHistory,
      log: nextLog,
    },
  };
}
