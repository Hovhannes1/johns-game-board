import { describe, expect, it } from 'vitest';
import type { CardId, GameState } from './index';
import {
  CARD_IDS,
  TWO_PLAYER_CARD_IDS,
  applyAction,
  computeStandings,
  createGame,
  getPublicView,
  setValue,
} from './index';

const SEED = 'a'.repeat(64);

function makeSeats(n: number) {
  return Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i}` }));
}

function withState(base: GameState, patch: Partial<GameState>): GameState {
  return { ...base, ...patch };
}

describe('aramazd deck & setup', () => {
  it('builds 54 cards (6 colours × 1..9) and removes 2 colours (36 cards) for 2 players', () => {
    expect(CARD_IDS).toHaveLength(54);
    expect(new Set(CARD_IDS).size).toBe(54);
    expect(TWO_PLAYER_CARD_IDS).toHaveLength(36);

    const twoP = createGame({ players: makeSeats(2), startingPlayerIndex: 0 }, SEED);
    expect(twoP.hands).toHaveLength(2);
    expect(twoP.hands[0]).toHaveLength(9);
    expect(twoP.hands[1]).toHaveLength(9);
    for (const c of [...twoP.hands[0]!, ...twoP.hands[1]!]) {
      expect(c[0]).not.toBe('P');
      expect(c[0]).not.toBe('T');
    }

    const sixP = createGame({ players: makeSeats(6), startingPlayerIndex: 0 }, SEED);
    expect(sixP.hands).toHaveLength(6);
    const dealt = sixP.hands.flat();
    expect(dealt).toHaveLength(54);
    expect(new Set(dealt).size).toBe(54);
  });

  it('computes highest possible multi-digit value from card numbers', () => {
    expect(setValue(['R2', 'B8'])).toBe(82);
    expect(setValue(['R2', 'R4', 'R9'])).toBe(942);
    expect(setValue(['G5'])).toBe(5);
    expect(setValue([])).toBe(0);
  });
});

describe('aramazd turn rules (Rules A, B, C, pickup, and passing)', () => {
  it('enforces lead, Rule A (count), Rule B (same number or colour), Rule C (higher value), and pickup', () => {
    const base = createGame({ players: makeSeats(3), startingPlayerIndex: 0 }, SEED);
    const s0 = withState(base, {
      hands: [
        ['R3', 'B7', 'G2'],
        ['B2', 'B8', 'G8', 'Y4'],
        ['R8', 'Y2', 'P9', 'T9'],
      ],
    });

    // Cannot pass on empty middle
    expect(applyAction(s0, { playerId: 'p0', type: 'PASS' })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'CANNOT_PASS_ON_LEAD' }),
    });

    // Cannot lead 2 cards when hand has 3 non-matching cards
    expect(applyAction(s0, { playerId: 'p0', type: 'PLAY', cards: ['R3', 'B7'] })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'INVALID_LEAD' }),
    });

    // Seat 0 leads R3 -> middle is ['R3']
    const r1 = applyAction(s0, { playerId: 'p0', type: 'PLAY', cards: ['R3'] });
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.middle).toEqual(['R3']);
    expect(r1.state.hands[0]).toEqual(['B7', 'G2']);

    // Seat 1 cannot play 3 cards onto 1 card (Rule A)
    expect(
      applyAction(r1.state, { playerId: 'p1', type: 'PLAY', cards: ['B2', 'B8', 'G8'] }),
    ).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'WRONG_CARD_COUNT' }),
    });

    // Seat 1 cannot play mixed colour + mixed number (Rule B)
    expect(applyAction(r1.state, { playerId: 'p1', type: 'PLAY', cards: ['B8', 'Y4'] })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'CARDS_MUST_MATCH' }),
    });

    // Seat 1 cannot play lower value B2 <= R3 (Rule C)
    expect(applyAction(r1.state, { playerId: 'p1', type: 'PLAY', cards: ['B2'] })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'VALUE_TOO_LOW' }),
    });

    // Seat 1 plays same-colour pair B2 + B8 (= 82 > 3) and auto-picks up R3 from 1-card middle
    const r2 = applyAction(r1.state, { playerId: 'p1', type: 'PLAY', cards: ['B2', 'B8'] });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.middle).toEqual(['B8', 'B2']);
    expect(r2.state.hands[1]).toEqual(['G8', 'Y4', 'R3']);

    // Seat 2 cannot tie 82 with R8+Y2 (isn't uniform anyway) or equal value; and must specify pickup for 2-card middle
    expect(applyAction(r2.state, { playerId: 'p2', type: 'PLAY', cards: ['P9', 'T9'] })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'PICKUP_REQUIRED' }),
    });

    // Seat 2 cannot pick up a card they just played
    expect(
      applyAction(r2.state, {
        playerId: 'p2',
        type: 'PLAY',
        cards: ['P9', 'T9'],
        pickup: 'P9',
      }),
    ).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'INVALID_PICKUP' }),
    });

    // Seat 2 plays P9 + T9 (= 99 > 82), keeps B8, discards B2
    const r3 = applyAction(r2.state, {
      playerId: 'p2',
      type: 'PLAY',
      cards: ['P9', 'T9'],
      pickup: 'B8',
    });
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.state.middle).toEqual(['P9', 'T9']);
    expect(r3.state.hands[2]).toEqual(['R8', 'Y2', 'B8']);
  });

  it('treats passing as temporary and clears the middle once everyone else passes consecutively', () => {
    const base = createGame({ players: makeSeats(3), startingPlayerIndex: 0 }, SEED);
    let state = withState(base, {
      hands: [
        ['R4', 'G9'],
        ['B6', 'Y8'],
        ['P7', 'T2'],
      ],
    });

    // p0 leads R4
    const a1 = applyAction(state, { playerId: 'p0', type: 'PLAY', cards: ['R4'] });
    if (!a1.ok) throw new Error(a1.error.code);
    state = a1.state;

    // p1 passes temporarily
    const a2 = applyAction(state, { playerId: 'p1', type: 'PASS' });
    if (!a2.ok) throw new Error(a2.error.code);
    state = a2.state;
    expect(state.middle).toEqual(['R4']);

    // p2 plays P7 (keeps R4)
    const a3 = applyAction(state, { playerId: 'p2', type: 'PLAY', cards: ['P7'] });
    if (!a3.ok) throw new Error(a3.error.code);
    state = a3.state;
    expect(state.lastPlaySeat).toBe(2);

    // p0 passes
    const a4 = applyAction(state, { playerId: 'p0', type: 'PASS' });
    if (!a4.ok) throw new Error(a4.error.code);
    state = a4.state;
    expect(state.middle).toEqual(['P7']); // Still not cleared!

    // p1 (who passed earlier!) can play Y8 now!
    const a5 = applyAction(state, { playerId: 'p1', type: 'PLAY', cards: ['Y8'] });
    if (!a5.ok) throw new Error(a5.error.code);
    state = a5.state;
    expect(state.lastPlaySeat).toBe(1);

    // Now p2 and p0 pass consecutively -> clears middle and p1 starts Round 2!
    const a6 = applyAction(state, { playerId: 'p2', type: 'PASS' });
    if (!a6.ok) throw new Error(a6.error.code);
    const a7 = applyAction(a6.state, { playerId: 'p0', type: 'PASS' });
    if (!a7.ok) throw new Error(a7.error.code);
    state = a7.state;

    expect(state.middle).toEqual([]);
    expect(state.lastPlaySeat).toBeNull();
    expect(state.roundNo).toBe(2);
    expect(state.currentSeat).toBe(1);
  });
});

describe('aramazd hand endings, scoring, game lengths, and redaction', () => {
  it('supports Method 1 (starting a new round by playing all matching cards at once)', () => {
    const base = createGame(
      { players: makeSeats(3), startingPlayerIndex: 0, options: { gameLength: 'standard' } },
      SEED,
    );
    const state = withState(base, {
      hands: [
        ['B2', 'B6', 'B9'],
        ['R1', 'Y3', 'G5', 'P7'],
        ['R8', 'T4'],
      ],
    });

    const view0 = getPublicView(state, 'p0');
    expect(view0.canPlayMatchingHand).toBe(true);
    expect(view0.players[1]!.hand).toBeNull();
    expect(view0.players[1]!.handCount).toBe(4);

    // Seat 0 plays all 3 Sapphire cards at once to finish Hand 1 immediately
    const res = applyAction(state, {
      playerId: 'p0',
      type: 'PLAY',
      cards: ['B2', 'B6', 'B9'] as CardId[],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.history).toHaveLength(1);
    expect(res.state.history[0]).toMatchObject({
      handNo: 1,
      finisherSeat: 0,
      finishMethod: 'matchingHand',
      delta: [0, 4, 2],
      totalsAfter: [0, 4, 2],
    });
    // Hand 2 deals 9 fresh cards and rotates starter clockwise from 0 -> 1
    expect(res.state.status).toBe('playing');
    expect(res.state.handNo).toBe(2);
    expect(res.state.handStarter).toBe(1);
    expect(res.state.currentSeat).toBe(1);
    expect(res.state.hands[0]).toHaveLength(9);
  });

  it('supports Method 2 (emptying hand mid-round skips pickup) and ends match at point limit with lowest-score winner', () => {
    const base = createGame(
      { players: makeSeats(3), startingPlayerIndex: 0, options: { gameLength: 'short' } },
      SEED,
    );
    const state = withState(base, {
      scores: [3, 8, 3],
      middle: ['R5', 'R2'],
      lastPlaySeat: 1,
      currentSeat: 0,
      hands: [
        ['G7', 'Y7'], // Seat 0 will empty hand -> stays at 3 pts
        ['B1', 'P4', 'T6'], // Seat 1 has 3 cards left -> 8 + 3 = 11 >= 10 (Short limit!)
        ['R9'], // Seat 2 has 1 card left -> 3 + 1 = 4 pts
      ],
    });

    // Supplying a pickup when emptying hand is rejected
    expect(
      applyAction(state, { playerId: 'p0', type: 'PLAY', cards: ['G7', 'Y7'], pickup: 'R5' }),
    ).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'UNEXPECTED_PICKUP' }),
    });

    // Emptying hand without pickup ends hand and triggers 10-point Short game end
    const res = applyAction(state, { playerId: 'p0', type: 'PLAY', cards: ['G7', 'Y7'] });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.state.status).toBe('finished');
    expect(res.state.scores).toEqual([3, 11, 4]);
    expect(res.state.result?.winners).toEqual(['p0']);
    expect(res.state.result?.standings[0]).toMatchObject({
      playerId: 'p0',
      points: 3,
      rank: 1,
      winner: true,
    });
  });

  it('supports Super short (1 hand) and shared victory on tied fewest points', () => {
    const base = createGame(
      { players: makeSeats(3), startingPlayerIndex: 0, options: { gameLength: 'super-short' } },
      SEED,
    );
    const state = withState(base, {
      middle: ['R4'],
      lastPlaySeat: 1,
      currentSeat: 0,
      hands: [['B9'], ['G2', 'Y5'], ['P8']],
    });

    const res = applyAction(state, { playerId: 'p0', type: 'PLAY', cards: ['B9'] });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.status).toBe('finished');
    expect(res.state.scores).toEqual([0, 2, 1]);

    // Direct tie check on computeStandings
    const tied = computeStandings(makeSeats(3), [5, 16, 5]);
    expect(tied.filter((s) => s.winner).map((s) => s.playerId)).toEqual(['p0', 'p2']);
    expect(tied.map((s) => s.rank)).toEqual([1, 1, 3]);
  });
});
