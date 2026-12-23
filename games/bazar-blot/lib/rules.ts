import type { GameRulesSection } from '@/platform/games/types';

export const rules: readonly GameRulesSection[] = [
  {
    heading: 'Objective',
    body: 'Four players form two teams of two (partners sit across from each other). Play uses a 32-card deck (7 through Ace). The first team to reach the target score (101, 151, 201, or 301) wins the match.',
  },
  {
    heading: 'The Bazar',
    body: 'Players bid “X of suit” (8–25 in ♠ ♥ ♦ ♣ or Boy no-trump) or declare Kaput (win all 8 tricks). Defenders may declare Kontra; the bidding team may respond with Rekontra. Four consecutive passes end the bidding (or trigger a redeal if no one bid).',
  },
  {
    heading: 'Playing tricks',
    body: 'You must follow the led suit if able (and play a higher trump if trump is led). When void, you must play a trump (and over-trump if possible), unless your partner is already winning the trick. In Boy contracts, follow suit or play any card.',
  },
  {
    heading: 'Card values',
    body: 'Trump: J (20), 9 (14), A (11), 10 (10), K (4), Q (3). Other suits: A (11), 10 (10), K (4), Q (3), J (2). Boy: A (19), 10 (10), K (4), Q (3), J (2). Last trick adds +10 points (162 total per round).',
  },
  {
    heading: 'Combinations',
    body: 'Terz (3 in a row, 20 pts), 50 (4 in a row, 50 pts), 100 (5+ in a row, 100 pts), and Four of a kind (100–200 pts). Only the winning team’s combinations score after trick 1; Blot-Reblot (K + Q of trump, 20 pts) always counts. When the optional 4×7 / 4×8 rule is enabled, holding four 7s allows calling a redeal during bidding, and declaring four 8s cancels all other combinations (except Blot-Reblot).',
  },
  {
    heading: 'Reverse Kaput',
    body: 'If the bidding team wins 0 tricks, they lose the match immediately regardless of score.',
  },
];
