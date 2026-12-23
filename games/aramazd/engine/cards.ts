export const COLORS = ['R', 'Y', 'G', 'B', 'P', 'T'] as const;
export const TWO_PLAYER_COLORS = ['R', 'Y', 'G', 'B'] as const;
export type CardColor = (typeof COLORS)[number];

export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export type CardRank = (typeof RANKS)[number];

export type CardId = `${CardColor}${CardRank}`;

export const CARD_IDS: readonly CardId[] = COLORS.flatMap((c) =>
  RANKS.map((r) => `${c}${r}` as CardId),
);

export const TWO_PLAYER_CARD_IDS: readonly CardId[] = TWO_PLAYER_COLORS.flatMap((c) =>
  RANKS.map((r) => `${c}${r}` as CardId),
);

const COLOR_ORDER: Record<CardColor, number> = {
  R: 0,
  Y: 1,
  G: 2,
  B: 3,
  P: 4,
  T: 5,
};

export function deckForPlayerCount(playerCount: number): readonly CardId[] {
  return playerCount === 2 ? TWO_PLAYER_CARD_IDS : CARD_IDS;
}

export function colorOf(card: CardId): CardColor {
  return card[0] as CardColor;
}

export function rankOf(card: CardId): CardRank {
  return Number(card[1]) as CardRank;
}

/** Sorts a set highest digit first so its visual order matches its numeric value. */
export function sortSetHighFirst(cards: readonly CardId[]): CardId[] {
  return [...cards].sort(
    (a, b) => rankOf(b) - rankOf(a) || COLOR_ORDER[colorOf(a)] - COLOR_ORDER[colorOf(b)],
  );
}

/** Highest base-10 integer formed by arranging the cards' digits descending (e.g. 2,4,9 -> 942). */
export function setValue(cards: readonly CardId[]): number {
  if (cards.length === 0) return 0;
  const sorted = sortSetHighFirst(cards);
  let val = 0;
  for (const c of sorted) {
    val = val * 10 + rankOf(c);
  }
  return val;
}

/** Rule B & Method 1: all cards share the same number OR all share the same colour. */
export function isUniformColorOrRank(cards: readonly CardId[]): boolean {
  if (cards.length <= 1) return true;
  const firstColor = colorOf(cards[0]!);
  const firstRank = rankOf(cards[0]!);
  return (
    cards.every((c) => colorOf(c) === firstColor) || cards.every((c) => rankOf(c) === firstRank)
  );
}
