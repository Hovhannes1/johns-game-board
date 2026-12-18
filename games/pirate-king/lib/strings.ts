import type { Suit } from '@/games/pirate-king/engine/cards';

export const strings = {
  appName: 'Pirate King',
  tagline:
    'Bid your tricks with a Yo-Ho-Ho across ten cutthroat hands of pirates, mermaids, and black flags.',
  suits: {
    Y: 'Yellow',
    B: 'Blue',
    R: 'Red',
    K: 'Black Flag',
  } as Record<Suit, string>,
  suitSymbols: {
    Y: '☀',
    B: '⚓',
    R: '⚔',
    K: '☠',
  } as Record<Suit, string>,
  cards: {
    escape: 'Escape',
    pirate: 'Pirate',
    mermaid: 'Mermaid',
    scaryMary: 'Scary Mary',
    pirateKing: 'Pirate King',
  },
  home: {
    rules: 'Rules',
    backToAll: 'All games',
  },
  bidding: {
    region: 'Yo-Ho-Ho Bidding',
    prompt: (handNo: number) => `Hand ${handNo}/10 — Yo-Ho-Ho! Bid tricks:`,
    locked: (bid: number) => `Bid locked: ${bid} — waiting for crew…`,
    ready: '✊ Ready',
    thinking: '…',
  },
  scaryMary: {
    prompt: 'Play Scary Mary as:',
    asPirate: '⚔ Pirate',
    asEscape: '🏳 Escape',
    cancel: 'Cancel',
  },
  table: {
    dealer: 'Dealer',
    yourTurn: 'Your turn',
    waitingTurn: (name: string) => `Waiting for ${name}`,
    waitingBids: 'Waiting for all pirates to bid',
    leave: 'Leave',
    notepad: 'Notepad',
    showNotepad: 'Show notepad score history',
    handLabel: (handNo: number) => `Hand ${handNo}/10`,
    trickLabel: (trickNo: number, handNo: number) => `Trick ${trickNo}/${handNo}`,
    nextHand: 'Next hand',
    handSummaryTitle: (handNo: number) => `Hand ${handNo} Summary`,
    matchOverTitle: 'Battle Complete!',
  },
} as const;
