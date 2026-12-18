import type { CardId, Suit } from './cards';
import { cardKind, isSpecialCard, rankOf, suitOf } from './cards';
import type { TrickPlay } from './types';

/**
 * The first numbered suit card played in the trick sets the suit that must be followed.
 * Leading one or more special cards defers the led suit until a numbered suit card is played.
 */
export function ledSuitOf(plays: readonly TrickPlay[]): Suit | null {
  for (const p of plays) {
    const s = suitOf(p.card);
    if (s !== null) return s;
  }
  return null;
}

/**
 * Special cards may always be played. Otherwise, if a numbered suit has been led and the player
 * holds at least one card of that suit, they must follow that suit (even if they hold Black trump).
 */
export function legalCards(hand: readonly CardId[], plays: readonly TrickPlay[]): CardId[] {
  const led = ledSuitOf(plays);
  if (led === null) return [...hand];
  const hasLedSuit = hand.some((c) => suitOf(c) === led);
  if (!hasLedSuit) return [...hand];
  return hand.filter((c) => suitOf(c) === led || isSpecialCard(c));
}

function isEffectiveEscape(play: TrickPlay): boolean {
  const kind = cardKind(play.card);
  return kind === 'escape' || (kind === 'scaryMary' && play.scaryMaryAs === 'escape');
}

function isEffectivePirate(play: TrickPlay): boolean {
  const kind = cardKind(play.card);
  return kind === 'pirate' || (kind === 'scaryMary' && play.scaryMaryAs === 'pirate');
}

/**
 * Resolves the winning seat of a completed trick and any gold-coin bonus points earned on this
 * trick (which only score at end of hand if the winner meets their exact bid).
 */
export function resolveTrick(plays: readonly TrickPlay[]): { winner: number; bonus: number } {
  if (plays.length === 0) {
    throw new Error('Cannot resolve an empty trick');
  }

  // 1. All Escapes -> first Escape played wins.
  if (plays.every(isEffectiveEscape)) {
    return { winner: plays[0]!.seat, bonus: 0 };
  }

  const pirateKingPlay = plays.find((p) => cardKind(p.card) === 'pirateKing');
  const firstMermaid = plays.find((p) => cardKind(p.card) === 'mermaid');

  // 2. Mermaid + Pirate King in the same trick -> first Mermaid always wins (+50 bonus).
  if (pirateKingPlay && firstMermaid) {
    return { winner: firstMermaid.seat, bonus: 50 };
  }

  // 3. Pirate King without Mermaid -> Pirate King wins (+30 per Pirate, including Scary Mary in any mode).
  if (pirateKingPlay) {
    const piratesCaught = plays.filter((p) => {
      const k = cardKind(p.card);
      return k === 'pirate' || k === 'scaryMary';
    }).length;
    return { winner: pirateKingPlay.seat, bonus: piratesCaught * 30 };
  }

  // 4. First Pirate (including Scary Mary played as Pirate) wins.
  const firstPirate = plays.find(isEffectivePirate);
  if (firstPirate) {
    return { winner: firstPirate.seat, bonus: 0 };
  }

  // 5. First Mermaid wins when no Pirates or Pirate King are present.
  if (firstMermaid) {
    return { winner: firstMermaid.seat, bonus: 0 };
  }

  // 6. Highest Black (skull-and-crossbones trump) card wins.
  let bestBlack: TrickPlay | null = null;
  for (const p of plays) {
    if (suitOf(p.card) === 'K') {
      if (!bestBlack || rankOf(p.card)! > rankOf(bestBlack.card)!) {
        bestBlack = p;
      }
    }
  }
  if (bestBlack) {
    return { winner: bestBlack.seat, bonus: 0 };
  }

  // 7. Highest card of the led suit wins.
  const led = ledSuitOf(plays)!;
  let bestLed: TrickPlay | null = null;
  for (const p of plays) {
    if (suitOf(p.card) === led) {
      if (!bestLed || rankOf(p.card)! > rankOf(bestLed.card)!) {
        bestLed = p;
      }
    }
  }
  return { winner: bestLed!.seat, bonus: 0 };
}
