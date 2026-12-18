export const SUITS = ['Y', 'B', 'R', 'K'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export type Rank = (typeof RANKS)[number];

export const CARD_IDS = [
  'Y1',
  'Y2',
  'Y3',
  'Y4',
  'Y5',
  'Y6',
  'Y7',
  'Y8',
  'Y9',
  'Y10',
  'Y11',
  'Y12',
  'Y13',
  'B1',
  'B2',
  'B3',
  'B4',
  'B5',
  'B6',
  'B7',
  'B8',
  'B9',
  'B10',
  'B11',
  'B12',
  'B13',
  'R1',
  'R2',
  'R3',
  'R4',
  'R5',
  'R6',
  'R7',
  'R8',
  'R9',
  'R10',
  'R11',
  'R12',
  'R13',
  'K1',
  'K2',
  'K3',
  'K4',
  'K5',
  'K6',
  'K7',
  'K8',
  'K9',
  'K10',
  'K11',
  'K12',
  'K13',
  'E1',
  'E2',
  'E3',
  'E4',
  'E5',
  'P1',
  'P2',
  'P3',
  'P4',
  'P5',
  'M1',
  'M2',
  'SM',
  'PK',
] as const;

export type CardId = (typeof CARD_IDS)[number];

export type CardKind = 'suit' | 'escape' | 'pirate' | 'mermaid' | 'scaryMary' | 'pirateKing';

export function cardKind(card: CardId): CardKind {
  if (card === 'PK') return 'pirateKing';
  if (card === 'SM') return 'scaryMary';
  const c0 = card[0];
  if (c0 === 'E') return 'escape';
  if (c0 === 'P') return 'pirate';
  if (c0 === 'M') return 'mermaid';
  return 'suit';
}

export function isSpecialCard(card: CardId): boolean {
  return cardKind(card) !== 'suit';
}

export function suitOf(card: CardId): Suit | null {
  if (cardKind(card) !== 'suit') return null;
  return card[0] as Suit;
}

export function rankOf(card: CardId): Rank | null {
  if (cardKind(card) !== 'suit') return null;
  return Number(card.slice(1)) as Rank;
}
