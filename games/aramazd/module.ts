import { z } from 'zod';
import {
  GAME_LENGTHS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  applyAction,
  autoIntent,
  createGame,
  getPublicView,
  replayGame,
} from '@/games/aramazd/engine';
import type {
  ActionIntent,
  GameAction,
  GameLength,
  GameState,
  GameView,
} from '@/games/aramazd/engine';
import { rules } from '@/games/aramazd/lib/rules';
import { strings } from '@/games/aramazd/lib/strings';
import { intentSchema } from '@/games/aramazd/protocol';
import type { GameModule } from '@/platform/games/types';

const optionsSchema = z.strictObject({
  gameLength: z.enum(GAME_LENGTHS),
});

export const aramazdModule: GameModule<GameState, ActionIntent, GameAction, GameView> = {
  id: 'aramazd',
  title: strings.appName,
  tagline: strings.tagline,
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  rules,
  intentSchema,
  options: {
    schema: optionsSchema,
    defaults: { gameLength: 'standard' },
    fields: [
      {
        key: 'gameLength',
        label: 'Game length',
        choices: GAME_LENGTHS.map((v) => ({ value: v, label: strings.gameLengths[v] })),
      },
    ],
  },

  create(config, seed) {
    const gameLength = config.options?.gameLength as GameLength | undefined;
    return createGame(
      {
        players: config.players,
        ...(config.startingPlayerIndex === undefined
          ? {}
          : { startingPlayerIndex: config.startingPlayerIndex }),
        options: {
          ...(gameLength === undefined ? {} : { gameLength }),
        },
      },
      seed,
    );
  },

  apply(state, playerId, intent) {
    const normalized: ActionIntent =
      intent.type === 'PLAY' && intent.pickup === undefined
        ? { type: 'PLAY', cards: intent.cards }
        : intent;
    const result = applyAction(state, { ...normalized, playerId });
    return result.ok ? { ok: true, state: result.state } : { ok: false, error: result.error };
  },

  replay(record) {
    const gameLength = record.options?.gameLength as GameLength | undefined;
    return replayGame(
      {
        players: record.seats,
        ...(record.startingPlayerIndex === undefined
          ? {}
          : { startingPlayerIndex: record.startingPlayerIndex }),
        options: {
          ...(gameLength === undefined ? {} : { gameLength }),
        },
      },
      record.seed,
      record.actions,
    );
  },

  viewFor(state, viewerId) {
    return getPublicView(state, viewerId);
  },

  autoIntent(state, playerId) {
    return autoIntent(state, playerId);
  },

  versionOf(state) {
    return state.version;
  },

  statusOf(state) {
    return state.status;
  },

  currentPlayer(state) {
    const p = state.players[state.currentSeat];
    return p ? { id: p.id, name: p.name } : null;
  },

  turnKey(state) {
    return `${state.handNo}:${state.roundNo}:${state.turnSeq}`;
  },

  playersOf(state) {
    return state.players.map((p) => ({ id: p.id, name: p.name }));
  },

  lastAction(state) {
    const entry = state.log.at(-1);
    return entry ? ({ ...entry.action, playerId: entry.playerId } as GameAction) : null;
  },

  resultOf(state) {
    if (!state.result) return null;
    return {
      rounds: state.history.length,
      reason: state.result.reason,
      standings: state.result.standings.map((s) => ({
        name: state.players[s.seat]!.name,
        points: s.points,
        rank: s.rank,
        winner: s.winner,
      })),
    };
  },
};
