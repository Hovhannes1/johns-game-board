import type { GameRulesSection } from '@/platform/games/types';

export const rules: readonly GameRulesSection[] = [
  {
    heading: 'Components & setup',
    body: '54 cards numbered 1–9 across 6 colours. Each hand shuffles the deck and deals 9 cards face down to each of the 2–6 players, setting any remaining cards aside. In a 2-player game, two colours are removed (36-card deck) for a faster, tighter duel. Play proceeds clockwise; the starting player rotates clockwise each new hand.',
  },
  {
    heading: 'Starting a round',
    body: 'The round leader plays 1 card face up to the middle of the table. If all remaining cards in the leader’s hand share the same number or the same colour, they may play all of them at once to end the hand immediately!',
  },
  {
    heading: 'On your turn: play or pass',
    items: [
      'Rule A — Card count: play either the same number of cards as the middle set, or one more card (against 2 cards you may play 2 or 3).',
      'Rule B — Matching set: multiple cards played together must all share either the same number or the same colour.',
      'Rule C — Higher value: arrange your played cards’ digits from highest to lowest to form a number (2, 4 and 9 = 942). Your new set must beat the current middle value.',
      'Pick up 1 card: after playing (unless your hand is now empty), take 1 card from the previous middle set into your hand and discard the rest. You can never pick up a card you just played.',
      'Pass: skip your turn for now — you may still play later in the same round. When everyone except the last player who played passes consecutively, the middle is discarded and that player leads a fresh round.',
    ],
  },
  {
    heading: 'Ending a hand & scoring',
    body: 'As soon as any player empties their hand (skipping pickup), the hand ends immediately. Every card left in your hand gives you +1 point.',
  },
  {
    heading: 'Game length & winning',
    body: 'Configure the target in the lobby before starting: Super short (1 hand), Short (10 points), Standard (15 points), or Long (20 points). The game ends as soon as anyone reaches or exceeds the point limit, and the player with the fewest total points wins (ties share victory).',
  },
];
