import { describe, expect, it } from 'vitest';
import { createRng } from '@/platform/engine/rng';
import type { ActionIntent } from './index';
import {
  CARDS_PER_HAND,
  GAME_LENGTHS,
  POINT_LIMITS,
  applyAction,
  autoIntent,
  createGame,
  getPublicView,
  legalPlaySets,
  replayGame,
} from './index';

function makeSeed(n: number): string {
  return n.toString(16).padStart(64, 'b');
}

describe('aramazd random-play fuzz across 2..6 players and all game lengths', () => {
  it('completes 60 full games with valid redaction, <=9 hand invariant, and exact replay', () => {
    for (let gameIdx = 0; gameIdx < 60; gameIdx++) {
      const playerCount = 2 + (gameIdx % 5); // 2, 3, 4, 5, 6
      const gameLength = GAME_LENGTHS[gameIdx % GAME_LENGTHS.length]!;
      const players = Array.from({ length: playerCount }, (_, i) => ({
        id: `p${i}`,
        name: `Player ${i}`,
      }));
      const seed = makeSeed(2000 + gameIdx);
      const botRng = createRng(seed, [77, gameIdx, 0]);

      let state = createGame({ players, options: { gameLength } }, seed);
      let steps = 0;

      while (state.status === 'playing') {
        steps++;
        expect(steps).toBeLessThan(4000);

        for (const h of state.hands) {
          expect(h.length).toBeLessThanOrEqual(CARDS_PER_HAND);
        }

        const seat = state.currentSeat;
        const playerId = players[seat]!.id;
        const hand = state.hands[seat]!;
        const sets = legalPlaySets(hand, state.middle);

        let intent: ActionIntent;
        if (botRng.nextInt(12) === 0) {
          intent = autoIntent(state, playerId)!;
        } else if (sets.length === 0 || (state.middle.length > 0 && botRng.nextInt(5) === 0)) {
          intent = { type: 'PASS' };
        } else {
          // Prefer multi-card sets when available so hands shed briskly like real play
          const multi = sets.filter((s) => s.length > 1);
          const pool = multi.length > 0 && botRng.nextInt(4) !== 0 ? multi : sets;
          const cards = pool[botRng.nextInt(pool.length)]!;
          const empties = cards.length === hand.length;
          if (state.middle.length === 0 || empties) {
            intent = { type: 'PLAY', cards };
          } else if (state.middle.length === 1) {
            intent =
              botRng.nextInt(2) === 0
                ? { type: 'PLAY', cards }
                : { type: 'PLAY', cards, pickup: state.middle[0]! };
          } else {
            const pickup = state.middle[botRng.nextInt(state.middle.length)]!;
            intent = { type: 'PLAY', cards, pickup };
          }
        }

        const res = applyAction(state, { ...intent, playerId });
        expect(res.ok).toBe(true);
        if (!res.ok) throw new Error(`${res.error.code}: ${res.error.message}`);
        state = res.state;

        // Spot-check redaction invariant
        const v0 = getPublicView(state, 'p0');
        expect(v0.players[0]!.hand).not.toBeNull();
        expect(v0.players[1]!.hand).toBeNull();
      }

      expect(state.status).toBe('finished');
      expect(state.result).not.toBeNull();
      const minScore = Math.min(...state.scores);
      for (const standing of state.result!.standings) {
        expect(standing.winner).toBe(standing.points === minScore);
      }
      if (gameLength === 'super-short') {
        expect(state.history).toHaveLength(1);
      } else {
        expect(Math.max(...state.scores)).toBeGreaterThanOrEqual(POINT_LIMITS[gameLength]);
      }

      // Verify exact deterministic replay from recorded log
      const actions = state.log.map((e) => ({ ...e.action, playerId: e.playerId }));
      const replayed = replayGame({ players, options: { gameLength } }, seed, actions);
      expect(replayed).toEqual(state);
    }
  });
});
