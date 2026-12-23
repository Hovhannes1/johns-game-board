import { z } from 'zod';
import { CARD_IDS } from '@/games/aramazd/engine/cards';
import type { ActionIntent } from '@/games/aramazd/engine/types';
import { CARDS_PER_HAND } from '@/games/aramazd/engine/types';

const cardSchema = z.enum(CARD_IDS);

export const intentSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('PLAY'),
    cards: z.array(cardSchema).min(1).max(CARDS_PER_HAND),
    pickup: cardSchema.optional(),
  }),
  z.strictObject({
    type: z.literal('PASS'),
  }),
]);

// Compile-time check that the schema produces engine intents.
const _intentCheck = (i: z.infer<typeof intentSchema>): ActionIntent =>
  i.type === 'PLAY' && i.pickup === undefined
    ? { type: 'PLAY', cards: i.cards }
    : (i as ActionIntent);
void _intentCheck;
