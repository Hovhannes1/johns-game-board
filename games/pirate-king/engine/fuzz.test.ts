import { describe, expect, it } from 'vitest';
import { createRng } from '@/platform/engine/rng';
import type { ActionIntent } from './index';
import {
  TOTAL_HANDS,
  applyAction,
  autoIntent,
  createGame,
  getPublicView,
  legalCards,
  replayGame,
} from './index';

function makeSeed(n: number): string {
  return n.toString(16).padStart(64, 'a');
}

describe('pirate-king random-play fuzz across 2..6 players', () => {
  it('completes 50 full 10-hand games with valid redaction and exact deterministic replay', () => {
    for (let gameIdx = 0; gameIdx < 50; gameIdx++) {
      const playerCount = 2 + (gameIdx % 5); // 2, 3, 4, 5, 6
      const players = Array.from({ length: playerCount }, (_, i) => ({
        id: `p${i}`,
        name: `Pirate ${i}`,
      }));
      const seed = makeSeed(1000 + gameIdx);
      const botRng = createRng(seed, [99, gameIdx, 0]);

      let state = createGame({ players }, seed);
      let steps = 0;

      while (state.status === 'playing') {
        steps++;
        expect(steps).toBeLessThan(2000);

        if (state.phase === 'bidding') {
          // Pick a random unbid player to exercise simultaneous out-of-order bidding
          const unbid = state.bids
            .map((b, idx) => (b === null ? idx : -1))
            .filter((idx) => idx >= 0);
          const seat = unbid[botRng.nextInt(unbid.length)]!;
          const bid = botRng.nextInt(state.handNo + 1);
          const res = applyAction(state, {
            playerId: players[seat]!.id,
            type: 'BID',
            bid,
          });
          expect(res.ok).toBe(true);
          if (!res.ok) throw new Error(res.error.code);
          state = res.state;
        } else {
          const seat = state.currentSeat;
          const hand = state.hands[seat]!;
          const legal = legalCards(hand, state.trick.plays);
          expect(legal.length).toBeGreaterThan(0);

          let intent: ActionIntent;
          if (botRng.nextInt(10) === 0) {
            intent = autoIntent(state, players[seat]!.id)!;
          } else {
            const card = legal[botRng.nextInt(legal.length)]!;
            intent =
              card === 'SM'
                ? {
                    type: 'PLAY',
                    card,
                    scaryMaryAs: botRng.nextInt(2) === 0 ? 'pirate' : 'escape',
                  }
                : { type: 'PLAY', card };
          }

          const res = applyAction(state, { ...intent, playerId: players[seat]!.id });
          expect(res.ok).toBe(true);
          if (!res.ok) throw new Error(res.error.code);
          state = res.state;
        }

        // Spot-check redaction invariant
        const v0 = getPublicView(state, 'p0');
        expect(v0.players[1]!.hand).toBeNull();
        if (state.phase === 'bidding' && state.status === 'playing') {
          expect(v0.players[1]!.bid).toBeNull();
        }
      }

      expect(state.status).toBe('finished');
      expect(state.history).toHaveLength(TOTAL_HANDS);
      expect(state.result).not.toBeNull();
      expect(state.result!.standings).toHaveLength(playerCount);

      // Verify full replay from recorded log
      const actions = state.log.map((e) => ({ ...e.action, playerId: e.playerId }));
      const replayed = replayGame({ players }, seed, actions);
      expect(replayed).toEqual(state);
    }
  });
});
