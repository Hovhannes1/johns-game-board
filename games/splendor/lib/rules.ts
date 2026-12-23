import type { GameRulesSection } from '@/platform/games/types';

export const rules: readonly GameRulesSection[] = [
  {
    heading: 'Goal',
    body: 'Collect gems, buy development cards and attract nobles. The first player to reach 15 prestige triggers the final round; the highest score then wins. Ties go to the player with fewer development cards.',
  },
  {
    heading: 'On your turn, do one thing',
    body: 'Take 3 gems of different colors. Or take 2 gems of the same color, if at least 4 of that color are in the bank. Or reserve a card (face up, or blind from the top of a deck) and take 1 gold. Or buy a face-up card or one of your reserved cards.',
  },
  {
    heading: 'Paying for cards',
    body: 'Each card you own gives a permanent 1-gem discount of its color. Gold replaces any missing gem. The game works out the cheapest payment and shows it before you confirm.',
  },
  {
    heading: 'Limits',
    body: 'You may hold at most 10 tokens at the end of your turn and at most 3 reserved cards. Reserved cards can only leave your hand by being bought.',
  },
  {
    heading: 'Nobles',
    body: 'At the end of your turn, a noble visits if your card bonuses meet its requirement (tokens do not count). Each noble is worth 3 prestige; only one can visit per turn.',
  },
  {
    heading: 'Fewer gems left',
    body: 'When fewer than 3 colors remain in the bank, take one gem of each remaining color. If you have no legal move at all, you pass.',
  },
];
