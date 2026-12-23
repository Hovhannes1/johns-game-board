import type { ApplyResult } from './errors';
import { err } from './errors';
import { validatePlay } from './play';
import { dealHandCards } from './setup';
import type {
  ActionIntent,
  GameAction,
  GameLength,
  GameState,
  HandSummary,
  PlayerSeat,
  Standing,
} from './types';
import { POINT_LIMITS, nextSeat } from './types';

export function computeStandings(
  players: readonly PlayerSeat[],
  scores: readonly number[],
): Standing[] {
  const minScore = Math.min(...scores);
  const indexed = players.map((p, seat) => ({
    seat,
    playerId: p.id,
    points: scores[seat]!,
  }));
  indexed.sort((a, b) => a.points - b.points || a.seat - b.seat);
  return indexed.map((entry) => {
    const strictlyBetter = scores.filter((pts) => pts < entry.points).length;
    return {
      seat: entry.seat,
      playerId: entry.playerId,
      points: entry.points,
      rank: strictlyBetter + 1,
      winner: entry.points === minScore,
    };
  });
}

export function isMatchOver(
  gameLength: GameLength,
  handNo: number,
  scores: readonly number[],
): boolean {
  if (gameLength === 'super-short') return handNo >= 1;
  const limit = POINT_LIMITS[gameLength];
  return scores.some((s) => s >= limit);
}

export function applyAction(state: GameState, action: GameAction): ApplyResult<GameState> {
  if (state.status === 'finished') return err('GAME_FINISHED');

  const n = state.players.length;
  const seat = state.players.findIndex((p) => p.id === action.playerId);
  if (seat < 0) return err('UNKNOWN_PLAYER');
  if (seat !== state.currentSeat) return err('NOT_YOUR_TURN');

  if (action.type === 'PASS') {
    if (state.middle.length === 0) return err('CANNOT_PASS_ON_LEAD');
    const intent: ActionIntent = { type: 'PASS' };
    const nextLog = [
      ...state.log,
      { version: state.version, playerId: action.playerId, seat, action: intent },
    ];
    const upcoming = nextSeat(seat, n);
    const roundCleared = upcoming === state.lastPlaySeat;

    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        roundNo: roundCleared ? state.roundNo + 1 : state.roundNo,
        currentSeat: upcoming,
        middle: roundCleared ? [] : state.middle,
        lastPlaySeat: roundCleared ? null : state.lastPlaySeat,
        log: nextLog,
      },
    };
  }

  // PLAY
  const hand = state.hands[seat]!;
  const checked = validatePlay(hand, state.middle, action.cards, action.pickup);
  if (!checked.ok) return { ok: false, error: checked.error };

  const playedSet = new Set(checked.sortedCards);
  const remaining = hand.filter((c) => !playedSet.has(c));
  const updatedSeatHand =
    checked.resolvedPickup !== null ? [...remaining, checked.resolvedPickup] : remaining;
  const nextHands = state.hands.map((h, s) => (s === seat ? updatedSeatHand : h));

  const intent: ActionIntent =
    checked.resolvedPickup !== null
      ? { type: 'PLAY', cards: checked.sortedCards, pickup: checked.resolvedPickup }
      : { type: 'PLAY', cards: checked.sortedCards };
  const nextLog = [
    ...state.log,
    { version: state.version, playerId: action.playerId, seat, action: intent },
  ];

  if (!checked.finishesHand) {
    return {
      ok: true,
      state: {
        ...state,
        version: state.version + 1,
        turnSeq: state.turnSeq + 1,
        currentSeat: nextSeat(seat, n),
        hands: nextHands,
        middle: checked.sortedCards,
        lastPlaySeat: seat,
        log: nextLog,
      },
    };
  }

  // Hand ended -> each card remaining in a player's hand adds 1 point
  const delta = nextHands.map((h) => h.length);
  const totalsAfter = state.scores.map((prev, s) => prev + delta[s]!);
  const summary: HandSummary = {
    handNo: state.handNo,
    finisherSeat: seat,
    finishMethod: checked.finishMethod ?? 'emptyHand',
    finalCards: checked.sortedCards,
    delta,
    totalsAfter,
  };
  const nextHistory = [...state.history, summary];

  if (isMatchOver(state.gameLength, state.handNo, totalsAfter)) {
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
        middle: checked.sortedCards,
        lastPlaySeat: seat,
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

  const nextHandNo = state.handNo + 1;
  const nextStarter = nextSeat(state.handStarter, n);

  return {
    ok: true,
    state: {
      ...state,
      version: state.version + 1,
      turnSeq: state.turnSeq + 1,
      handNo: nextHandNo,
      roundNo: 1,
      handStarter: nextStarter,
      currentSeat: nextStarter,
      hands: dealHandCards(state.seed, nextHandNo, n),
      middle: [],
      lastPlaySeat: null,
      scores: totalsAfter,
      history: nextHistory,
      log: nextLog,
    },
  };
}
