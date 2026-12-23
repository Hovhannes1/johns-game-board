import { isUniformColorOrRank, sortSetHighFirst } from './cards';
import type { ActionIntent, GameState } from './types';

export function autoIntent(state: GameState, playerId: string): ActionIntent | null {
  if (state.status !== 'playing') return null;
  const seat = state.players.findIndex((p) => p.id === playerId);
  if (seat < 0 || seat !== state.currentSeat) return null;

  if (state.middle.length > 0) {
    return { type: 'PASS' };
  }

  const hand = state.hands[seat]!;
  if (hand.length === 0) return null;
  if (hand.length > 1 && isUniformColorOrRank(hand)) {
    return { type: 'PLAY', cards: sortSetHighFirst(hand) };
  }
  const sorted = sortSetHighFirst(hand);
  return { type: 'PLAY', cards: [sorted.at(-1)!] };
}
