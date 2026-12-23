import { createRng, shuffle } from '@/platform/engine/rng';
import { applyAction } from './apply';
import type { CardId } from './cards';
import { deckForPlayerCount } from './cards';
import type { GameAction, GameConfig, GameLength, GameState } from './types';
import { CARDS_PER_HAND, GAME_LENGTHS, MAX_PLAYERS, MIN_PLAYERS } from './types';

export function dealHandCards(seed: string, handNo: number, playerCount: number): CardId[][] {
  const rng = createRng(seed, [handNo, 0, 0]);
  const deck = shuffle(deckForPlayerCount(playerCount), rng);
  return Array.from({ length: playerCount }, (_, seat) =>
    deck.slice(seat * CARDS_PER_HAND, (seat + 1) * CARDS_PER_HAND),
  );
}

export function createGame(config: GameConfig, seed: string): GameState {
  const n = config.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) {
    throw new Error(`Aramazd requires ${MIN_PLAYERS} to ${MAX_PLAYERS} players (got ${n})`);
  }

  const gameLength: GameLength = config.options?.gameLength ?? 'standard';
  if (!GAME_LENGTHS.includes(gameLength)) {
    throw new Error(`Invalid gameLength: ${String(gameLength)}`);
  }

  let handStarter: number;
  if (config.startingPlayerIndex !== undefined) {
    if (
      !Number.isInteger(config.startingPlayerIndex) ||
      config.startingPlayerIndex < 0 ||
      config.startingPlayerIndex >= n
    ) {
      throw new Error(`Invalid startingPlayerIndex: ${config.startingPlayerIndex}`);
    }
    handStarter = config.startingPlayerIndex;
  } else {
    handStarter = createRng(seed, [0, 0, 0]).nextInt(n);
  }

  return {
    version: 0,
    status: 'playing',
    seed,
    gameLength,
    players: config.players.map((p) => ({ id: p.id, name: p.name })),
    handNo: 1,
    roundNo: 1,
    handStarter,
    turnSeq: 0,
    currentSeat: handStarter,
    hands: dealHandCards(seed, 1, n),
    middle: [],
    lastPlaySeat: null,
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
