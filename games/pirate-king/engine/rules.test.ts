import { describe, expect, it } from 'vitest';
import {
  CARD_IDS,
  applyAction,
  autoIntent,
  cardKind,
  createGame,
  getPublicView,
  ledSuitOf,
  legalCards,
  replayGame,
  resolveTrick,
  scoreSeatHand,
} from './index';

const SEED = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const FOUR_PLAYERS = [
  { id: 'p0', name: 'Anne' },
  { id: 'p1', name: 'Blackbeard' },
  { id: 'p2', name: 'Calico' },
  { id: 'p3', name: 'Drake' },
];

describe('pirate-king 66-card deck & trick rules', () => {
  it('contains exact 66 unique cards matching the specification', () => {
    expect(CARD_IDS).toHaveLength(66);
    expect(new Set(CARD_IDS).size).toBe(66);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'suit')).toHaveLength(52);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'escape')).toHaveLength(5);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'pirate')).toHaveLength(5);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'mermaid')).toHaveLength(2);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'scaryMary')).toHaveLength(1);
    expect(CARD_IDS.filter((c) => cardKind(c) === 'pirateKing')).toHaveLength(1);
  });

  it('resolves ordinary suit vs black trump example from rulebook', () => {
    // Yellow 2, Yellow 12, Blue 13, Black 1 -> Black 1 wins
    const withBlack = resolveTrick([
      { seat: 0, card: 'Y2' },
      { seat: 1, card: 'Y12' },
      { seat: 2, card: 'B13' },
      { seat: 3, card: 'K1' },
    ]);
    expect(withBlack).toEqual({ winner: 3, bonus: 0 });

    // Without black card -> Yellow 12 wins
    const withoutBlack = resolveTrick([
      { seat: 0, card: 'Y2' },
      { seat: 1, card: 'Y12' },
      { seat: 2, card: 'B13' },
      { seat: 3, card: 'R13' },
    ]);
    expect(withoutBlack).toEqual({ winner: 1, bonus: 0 });
  });

  it('resolves all-Escape trick to the first Escape played (including Scary Mary as Escape)', () => {
    expect(
      resolveTrick([
        { seat: 2, card: 'SM', scaryMaryAs: 'escape' },
        { seat: 3, card: 'E1' },
        { seat: 0, card: 'E2' },
        { seat: 1, card: 'E3' },
      ]),
    ).toEqual({ winner: 2, bonus: 0 });
  });

  it('resolves multiple Pirates and multiple Mermaids to the first one played', () => {
    expect(
      resolveTrick([
        { seat: 0, card: 'K13' },
        { seat: 1, card: 'P2' },
        { seat: 2, card: 'SM', scaryMaryAs: 'pirate' },
        { seat: 3, card: 'M1' },
      ]),
    ).toEqual({ winner: 1, bonus: 0 });

    expect(
      resolveTrick([
        { seat: 0, card: 'M2' },
        { seat: 1, card: 'K13' },
        { seat: 2, card: 'M1' },
      ]),
    ).toEqual({ winner: 0, bonus: 0 });
  });

  it('awards +30 per Pirate when Pirate King wins, counting Scary Mary even as Escape', () => {
    expect(
      resolveTrick([
        { seat: 0, card: 'P1' },
        { seat: 1, card: 'PK' },
        { seat: 2, card: 'SM', scaryMaryAs: 'escape' },
        { seat: 3, card: 'P4' },
      ]),
    ).toEqual({ winner: 1, bonus: 90 });
  });

  it('awards +50 to the first Mermaid when Mermaid and Pirate King meet (even with Pirates present)', () => {
    expect(
      resolveTrick([
        { seat: 0, card: 'P1' },
        { seat: 1, card: 'PK' },
        { seat: 2, card: 'M2' },
        { seat: 3, card: 'M1' },
      ]),
    ).toEqual({ winner: 2, bonus: 50 });
  });

  it('enforces suit-following, defers led suit after special leads, and forbids trumping when able to follow', () => {
    // Yellow led -> must play Yellow or special card (Black K5 is NOT allowed while holding Y4)
    expect(legalCards(['Y4', 'K5', 'B9', 'P1', 'E1'], [{ seat: 0, card: 'Y10' }])).toEqual([
      'Y4',
      'P1',
      'E1',
    ]);

    // Special card led, then Blue played -> remaining players must follow Blue (or play special)
    const playsAfterSpecial = [
      { seat: 0, card: 'P1' as const },
      { seat: 1, card: 'E2' as const },
      { seat: 2, card: 'B7' as const },
    ];
    expect(ledSuitOf(playsAfterSpecial)).toBe('B');
    expect(legalCards(['B2', 'R11', 'K13', 'PK'], playsAfterSpecial)).toEqual(['B2', 'PK']);

    // Black led and player has no Black -> may play ordinary colour ( need not play Pirate )
    expect(legalCards(['Y3', 'P2'], [{ seat: 0, card: 'K8' }])).toEqual(['Y3', 'P2']);
    // Black led and player DOES have Black -> must play Black or special
    expect(legalCards(['Y3', 'K2', 'P2'], [{ seat: 0, card: 'K8' }])).toEqual(['K2', 'P2']);
  });
});

describe('pirate-king scoring', () => {
  it('matches all rulebook scoring examples and bonus rules', () => {
    // David bids 3, wins 3 -> +60
    expect(scoreSeatHand(5, 3, 3, 0)).toEqual({ baseDelta: 60, bonusAwarded: 0, delta: 60 });
    // Exact bid with +50 Mermaid bonus -> +90
    expect(scoreSeatHand(5, 2, 2, 50)).toEqual({ baseDelta: 40, bonusAwarded: 50, delta: 90 });
    // Simon bids 5, wins 1 -> -40 (and any captured bonus is lost!)
    expect(scoreSeatHand(6, 5, 1, 60)).toEqual({ baseDelta: -40, bonusAwarded: 0, delta: -40 });
    // Eloise in Hand 4 bids 0, wins 0 -> +40
    expect(scoreSeatHand(4, 0, 0, 0)).toEqual({ baseDelta: 40, bonusAwarded: 0, delta: 40 });
    // David in Hand 9 bids 0, takes 2 tricks -> -90
    expect(scoreSeatHand(9, 0, 2, 30)).toEqual({ baseDelta: -90, bonusAwarded: 0, delta: -90 });
  });
});

describe('pirate-king simultaneous bidding, redaction & replay', () => {
  it('accepts bids out of turn, hides opponents bids until all bid, and rejects illegal actions', () => {
    let state = createGame({ players: FOUR_PLAYERS, startingPlayerIndex: 0 }, SEED);
    expect(state.handNo).toBe(1);
    expect(state.dealer).toBe(3);
    expect(state.currentSeat).toBe(0);

    // Seat 2 bids before Seat 0!
    const badBid = applyAction(state, { playerId: 'p2', type: 'BID', bid: 2 });
    expect(badBid.ok).toBe(false);
    if (!badBid.ok) expect(badBid.error.code).toBe('INVALID_BID');

    const res2 = applyAction(state, { playerId: 'p2', type: 'BID', bid: 1 });
    expect(res2.ok).toBe(true);
    if (!res2.ok) return;
    state = res2.state;

    // Duplicate bid rejected
    const dup = applyAction(state, { playerId: 'p2', type: 'BID', bid: 0 });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe('ALREADY_BID');

    // View redaction during bidding: p2 sees their own bid (1), p0 sees p2 hasBid=true but bid=null, spectator sees all bids null
    const viewP2 = getPublicView(state, 'p2');
    expect(viewP2.players[2]!.bid).toBe(1);
    expect(viewP2.players[2]!.hand).toHaveLength(1);
    expect(viewP2.players[0]!.hand).toBeNull();

    const viewP0 = getPublicView(state, 'p0');
    expect(viewP0.players[2]!.hasBid).toBe(true);
    expect(viewP0.players[2]!.bid).toBeNull();

    const spectatorView = getPublicView(state, null);
    expect(spectatorView.players.every((p) => p.bid === null && p.hand === null)).toBe(true);

    // Remaining seats bid in arbitrary order: p0 -> p3 -> p1
    for (const [pid, bid] of [
      ['p0', 0],
      ['p3', 1],
      ['p1', 0],
    ] as const) {
      const r = applyAction(state, { playerId: pid, type: 'BID', bid });
      expect(r.ok).toBe(true);
      if (r.ok) state = r.state;
    }

    // All bids revealed simultaneously and phase flips to playing with leader = Seat 0
    expect(state.phase).toBe('playing');
    expect(state.currentSeat).toBe(0);
    const revealed = getPublicView(state, 'p0');
    expect(revealed.players.map((p) => p.bid)).toEqual([0, 0, 1, 1]);

    // Replay produces identical state
    const actions = state.log.map((e) => ({ ...e.action, playerId: e.playerId }));
    const replayed = replayGame({ players: FOUR_PLAYERS, startingPlayerIndex: 0 }, SEED, actions);
    expect(replayed).toEqual(state);
  });

  it('requires scaryMaryAs iff playing Scary Mary', () => {
    let state = createGame({ players: FOUR_PLAYERS.slice(0, 2), startingPlayerIndex: 0 }, SEED);
    // Force Seat 0 hand to ['SM', 'Y5'] in a 2-card playing state
    state = {
      ...state,
      handNo: 2,
      phase: 'playing',
      bids: [1, 1],
      hands: [
        ['SM', 'Y5'],
        ['B2', 'R4'],
      ],
    };

    const missingMode = applyAction(state, { playerId: 'p0', type: 'PLAY', card: 'SM' });
    expect(missingMode.ok).toBe(false);
    if (!missingMode.ok) expect(missingMode.error.code).toBe('SCARY_MARY_MODE_REQUIRED');

    const extraMode = applyAction(state, {
      playerId: 'p0',
      type: 'PLAY',
      card: 'Y5',
      scaryMaryAs: 'pirate',
    });
    expect(extraMode.ok).toBe(false);
    if (!extraMode.ok) expect(extraMode.error.code).toBe('INVALID_SCARY_MARY_MODE');

    const validSm = applyAction(state, {
      playerId: 'p0',
      type: 'PLAY',
      card: 'SM',
      scaryMaryAs: 'pirate',
    });
    expect(validSm.ok).toBe(true);

    // autoIntent handles SM safely
    expect(autoIntent(state, 'p0')).toEqual({
      type: 'PLAY',
      card: 'SM',
      scaryMaryAs: 'escape',
    });
  });
});
