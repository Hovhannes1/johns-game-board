import { createRng, shuffle } from '@/platform/engine/rng';
import type { CardId } from './cards';
import { CARD_IDS } from './cards';
import { applyAction } from './apply';
import type { GameAction, GameConfig, GameState } from './types';
import { MAX_PLAYERS, MIN_PLAYERS, nextSeat } from './types';

export function dealHandCards(seed: string, handNo: number, playerCount: number): CardId[][] {
  const rng = createRng(seed, [handNo, 0, 0]);
  const deck = shuffle(CARD_IDS, rng);
  return Array.from({ length: playerCount }, (_, seat) =>
    deck.slice(seat * handNo, (seat + 1) * handNo),
  );
}

export function createGame(config: GameConfig, seed: string): GameState {
  const n = config.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) {
    throw new Error(`Pirate King requires ${MIN_PLAYERS} to ${MAX_PLAYERS} players (got ${n})`);
  }

  let firstLeader: number;
  if (config.startingPlayerIndex !== undefined) {
    if (
      !Number.isInteger(config.startingPlayerIndex) ||
      config.startingPlayerIndex < 0 ||
      config.startingPlayerIndex >= n
    ) {
      throw new Error(`Invalid startingPlayerIndex: ${config.startingPlayerIndex}`);
    }
    firstLeader = config.startingPlayerIndex;
  } else {
    firstLeader = createRng(seed, [0, 0, 0]).nextInt(n);
  }

  const dealer = (firstLeader + n - 1) % n;
  const leader = nextSeat(dealer, n);

  return {
    version: 0,
    status: 'playing',
    seed,
    players: config.players.map((p) => ({ id: p.id, name: p.name })),
    handNo: 1,
    dealer,
    turnSeq: 0,
    currentSeat: leader,
    phase: 'bidding',
    hands: dealHandCards(seed, 1, n),
    bids: Array<number | null>(n).fill(null),
    tricksWon: Array<number>(n).fill(0),
    potentialBonus: Array<number>(n).fill(0),
    trickNo: 1,
    trick: {
      leader,
      plays: [],
    },
    lastTrick: null,
    scores: Array<number>(n).fill(0),
    history: [],
    log: [],
    result: null,
  };
}

export function replayGame(
  config: GameConfig,
  seed: string,
  actions: readonly GameAction[],
): GameState {
  let state = createGame(config, seed);
  for (const action of actions) {
    const res = applyAction(state, action);
    if (!res.ok) {
      throw new Error(`Replay failed at version ${state.version}: ${res.error.code}`);
    }
    state = res.state;
  }
  return state;
}
