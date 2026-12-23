import type { GameRulesSection } from '@/platform/games/types';

export const rules: readonly GameRulesSection[] = [
  {
    heading: 'Objective',
    body: 'The contest lasts 10 hands for 2–6 players. Hand 1 deals 1 card each, Hand 2 deals 2 cards each, up to 10 cards in Hand 10. Before each hand, everyone simultaneously bids (“YO – HO – HO!”) the exact number of tricks they intend to win. Highest score after 10 hands wins.',
  },
  {
    heading: '66-card deck',
    body: '52 colour cards (Yellow, Blue, Red, and Black Flag trump, each numbered 1–13), 5 Escape cards, 5 Pirate cards, 2 Mermaid cards, 1 Scary Mary card, and 1 Pirate King card.',
  },
  {
    heading: 'Following suit',
    body: 'The player to the dealer’s left leads Trick 1; each later trick is led by the previous winner. You must follow the led suit if able, except special cards may be played at any time. If a special card leads, the next numbered suit card played sets the led suit. Black Flag is trump and beats Yellow, Blue, and Red, but may only be played off-suit when you hold none of the led colour.',
  },
  {
    heading: 'Special cards',
    items: [
      'Escape (0): always loses, unless every card in the trick is an Escape (first Escape wins).',
      'Mermaid: beats all numbered suits (including Black Flag) and beguiles the Pirate King. Beaten by Pirates unless the Pirate King is also in the trick, in which case the first Mermaid always wins.',
      'Pirate: beats all numbered suits and Mermaids. The first Pirate played wins ties.',
      'Scary Mary: choose whether to play her as a Pirate or an Escape when playing the card.',
      'Pirate King: beats every card except a Mermaid.',
    ],
  },
  {
    heading: 'Scoring & zero bids',
    body: 'Hit an exact non-zero bid for +20 points per trick won; miss it and lose 10 points per trick off (and forfeit all bonuses). Bid 0 tricks and succeed for +10 × hand number; take even one trick on a 0 bid and lose 10 × hand number.',
  },
  {
    heading: 'Gold-coin bonuses (exact bid only)',
    body: 'Winning a trick with the Pirate King awards +30 points per Pirate in that trick (Scary Mary always counts as a Pirate, even if played as Escape). Catching the Pirate King with a Mermaid awards +50 points.',
  },
];
