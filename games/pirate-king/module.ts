import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  applyAction,
  autoIntent,
  createGame,
  getPublicView,
  replayGame,
} from '@/games/pirate-king/engine';
import type { ActionIntent, GameAction, GameState, GameView } from '@/games/pirate-king/engine';
import { rules } from '@/games/pirate-king/lib/rules';
import { strings } from '@/games/pirate-king/lib/strings';
import { intentSchema } from '@/games/pirate-king/protocol';
import type { GameModule } from '@/platform/games/types';

export const pirateKingModule: GameModule<GameState, ActionIntent, GameAction, GameView> = {
  id: 'pirate-king',
  title: strings.appName,
  tagline: strings.tagline,
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  rules,
  intentSchema,

  create(config, seed) {
    return createGame(
      {
        players: config.players,
        ...(config.startingPlayerIndex === undefined
          ? {}
          : { startingPlayerIndex: config.startingPlayerIndex }),
      },
      seed,
    );
  },

  apply(state, playerId, intent) {
    const normalized: ActionIntent =
      intent.type === 'PLAY' && intent.scaryMaryAs === undefined
        ? { type: 'PLAY', card: intent.card }
        : intent;
    const result = applyAction(state, { ...normalized, playerId });
    return result.ok ? { ok: true, state: result.state } : { ok: false, error: result.error };
  },

  replay(record) {
    return replayGame(
      {
        players: record.seats,
        ...(record.startingPlayerIndex === undefined
          ? {}
          : { startingPlayerIndex: record.startingPlayerIndex }),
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
    return `${state.handNo}:${state.phase}:${state.turnSeq}`;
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
