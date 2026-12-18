import { legalCards } from './play';
import type { ActionIntent, GameState } from './types';

export function autoIntent(state: GameState, playerId: string): ActionIntent | null {
  if (state.status !== 'playing') return null;
  const seat = state.players.findIndex((p) => p.id === playerId);
  if (seat < 0) return null;

  if (state.phase === 'bidding') {
    if (state.bids[seat] !== null) return null;
    return { type: 'BID', bid: 0 };
  }

  if (seat !== state.currentSeat) return null;
  const legal = legalCards(state.hands[seat]!, state.trick.plays);
  const card = legal[0];
  if (!card) return null;
  return card === 'SM' ? { type: 'PLAY', card, scaryMaryAs: 'escape' } : { type: 'PLAY', card };
}
