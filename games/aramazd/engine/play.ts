import type { CardId } from './cards';
import {
  COLORS,
  RANKS,
  colorOf,
  isUniformColorOrRank,
  rankOf,
  setValue,
  sortSetHighFirst,
} from './cards';
import type { EngineError, ErrorCode } from './errors';
import { ERROR_MESSAGES } from './errors';
import type { FinishMethod } from './types';

export type PlayValidation =
  | {
      ok: true;
      sortedCards: CardId[];
      resolvedPickup: CardId | null;
      finishesHand: boolean;
      finishMethod: FinishMethod | null;
    }
  | { ok: false; error: EngineError };

function fail(code: ErrorCode): PlayValidation {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}

/** True when the round leader can end the hand immediately via Method 1 (2+ matching cards). */
export function canPlayMatchingHand(hand: readonly CardId[], middle: readonly CardId[]): boolean {
  return middle.length === 0 && hand.length > 1 && isUniformColorOrRank(hand);
}

export function validatePlay(
  hand: readonly CardId[],
  middle: readonly CardId[],
  cards: readonly CardId[],
  pickup?: CardId,
): PlayValidation {
  if (cards.length < 1) return fail('EMPTY_PLAY');
  if (new Set(cards).size !== cards.length) return fail('DUPLICATE_CARDS');
  for (const c of cards) {
    if (!hand.includes(c)) return fail('CARD_NOT_IN_HAND');
  }

  const sortedCards = sortSetHighFirst(cards);
  const emptiesHand = cards.length === hand.length;

  // Starting a round (empty middle)
  if (middle.length === 0) {
    if (pickup !== undefined) return fail('UNEXPECTED_PICKUP');
    if (cards.length === 1) {
      return {
        ok: true,
        sortedCards,
        resolvedPickup: null,
        finishesHand: emptiesHand,
        finishMethod: emptiesHand ? 'emptyHand' : null,
      };
    }
    if (emptiesHand && isUniformColorOrRank(cards)) {
      return {
        ok: true,
        sortedCards,
        resolvedPickup: null,
        finishesHand: true,
        finishMethod: 'matchingHand',
      };
    }
    return fail('INVALID_LEAD');
  }

  // Responding to a non-empty middle set
  if (cards.length !== middle.length && cards.length !== middle.length + 1) {
    return fail('WRONG_CARD_COUNT');
  }
  if (!isUniformColorOrRank(cards)) {
    return fail('CARDS_MUST_MATCH');
  }
  if (setValue(sortedCards) <= setValue(middle)) {
    return fail('VALUE_TOO_LOW');
  }

  // Method 2: playing your remaining cards ends the hand immediately with no pickup
  if (emptiesHand) {
    if (pickup !== undefined) return fail('UNEXPECTED_PICKUP');
    return {
      ok: true,
      sortedCards,
      resolvedPickup: null,
      finishesHand: true,
      finishMethod: 'emptyHand',
    };
  }

  if (middle.length === 1) {
    const only = middle[0]!;
    if (pickup !== undefined && pickup !== only) return fail('INVALID_PICKUP');
    return {
      ok: true,
      sortedCards,
      resolvedPickup: only,
      finishesHand: false,
      finishMethod: null,
    };
  }

  if (pickup === undefined) return fail('PICKUP_REQUIRED');
  if (!middle.includes(pickup)) return fail('INVALID_PICKUP');
  return {
    ok: true,
    sortedCards,
    resolvedPickup: pickup,
    finishesHand: false,
    finishMethod: null,
  };
}

function combinations<T>(items: readonly T[], k: number): T[][] {
  if (k <= 0 || k > items.length) return [];
  if (k === 1) return items.map((x) => [x]);
  if (k === items.length) return [[...items]];
  const out: T[][] = [];
  const pick = (start: number, acc: T[]) => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i <= items.length - (k - acc.length); i++) {
      acc.push(items[i]!);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/** Enumerates every distinct legal card set (sorted high-first) playable from `hand` onto `middle`. */
export function legalPlaySets(hand: readonly CardId[], middle: readonly CardId[]): CardId[][] {
  if (hand.length === 0) return [];
  if (middle.length === 0) {
    const sets: CardId[][] = hand.map((c) => [c]);
    if (hand.length > 1 && isUniformColorOrRank(hand)) {
      sets.push(sortSetHighFirst(hand));
    }
    return sets;
  }

  const targetValue = setValue(middle);
  const sizes = [middle.length, middle.length + 1];
  const seen = new Set<string>();
  const out: CardId[][] = [];

  const considerGroup = (group: readonly CardId[]) => {
    for (const k of sizes) {
      if (k === 1) {
        for (const c of group) {
          if (rankOf(c) > targetValue && !seen.has(c)) {
            seen.add(c);
            out.push([c]);
          }
        }
      } else if (group.length >= k) {
        for (const sub of combinations(group, k)) {
          const sorted = sortSetHighFirst(sub);
          const key = sorted.join(',');
          if (!seen.has(key) && setValue(sorted) > targetValue) {
            seen.add(key);
            out.push(sorted);
          }
        }
      }
    }
  };

  for (const color of COLORS) {
    considerGroup(hand.filter((c) => colorOf(c) === color));
  }
  for (const rank of RANKS) {
    considerGroup(hand.filter((c) => rankOf(c) === rank));
  }

  return out;
}
