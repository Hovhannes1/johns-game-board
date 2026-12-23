import type { CardColor } from '@/games/aramazd/engine/cards';
import type { GameLength } from '@/games/aramazd/engine/types';

export const strings = {
  appName: 'Aramazd',
  tagline:
    'Outclimb the table with matching sets of high numbers, snatch one card back, and shed your hand for the fewest points.',
  colors: {
    R: 'Crimson',
    Y: 'Gold',
    G: 'Jade',
    B: 'Cobalt',
    P: 'Berry',
    T: 'Obsidian',
  } satisfies Record<CardColor, string>,
  gameLengths: {
    'super-short': 'Super short (1 hand)',
    short: 'Short (10 points)',
    standard: 'Standard (15 points)',
    long: 'Long (20 points)',
  } satisfies Record<GameLength, string>,
  goalBadge: {
    'super-short': '1 hand',
    short: 'Limit: 10 pts',
    standard: 'Limit: 15 pts',
    long: 'Limit: 20 pts',
  } satisfies Record<GameLength, string>,
  home: {
    rules: 'Rules',
    backToAll: 'All games',
  },
  table: {
    starter: 'Starter',
    leader: 'Lead',
    yourTurn: 'Your turn',
    waitingTurn: (name: string) => `Waiting for ${name}`,
    handRoundLabel: (handNo: number, roundNo: number) => `Hand ${handNo} · Round ${roundNo}`,
    scorepad: 'Scores',
    showScorepad: 'Show score history',
    emptyMiddle: 'New round — play 1 card to lead',
    matchingHandReady: 'All your cards match — play your whole hand to finish!',
    playAllMatching: 'Play full hand!',
    playedBy: (name: string) => `Set by ${name}`,
    middleValueLabel: (value: number, count: number) =>
      `Value ${value} · ${count} ${count === 1 ? 'card' : 'cards'}`,
    tapPickupHint: 'Tap 1 middle card to keep',
    autoPickupHint: 'Auto-keeps the middle card',
    emptiesHandHint: 'Empties your hand — no pickup!',
    play: 'Play',
    pass: 'Pass',
    clear: 'Clear',
    sortRank: 'Sort: 9–1',
    sortColor: 'Sort: Colour',
    nextHand: 'Next hand',
    handSummaryTitle: (handNo: number) => `Hand ${handNo} Summary`,
    matchOverTitle: 'Game Over!',
  },
} as const;
