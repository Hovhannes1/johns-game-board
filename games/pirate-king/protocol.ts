import { z } from 'zod';
import { CARD_IDS } from '@/games/pirate-king/engine/cards';
import type { ActionIntent } from '@/games/pirate-king/engine/types';
import { TOTAL_HANDS } from '@/games/pirate-king/engine/types';

const cardSchema = z.enum(CARD_IDS);

export const intentSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('BID'),
    bid: z.number().int().min(0).max(TOTAL_HANDS),
  }),
  z.strictObject({
    type: z.literal('PLAY'),
    card: cardSchema,
    scaryMaryAs: z.enum(['pirate', 'escape']).optional(),
  }),
]);

// Compile-time check that the schema produces engine intents.
const _intentCheck = (i: z.infer<typeof intentSchema>): ActionIntent =>
  i.type === 'PLAY' && i.scaryMaryAs === undefined
    ? { type: 'PLAY', card: i.card }
    : (i as ActionIntent);
void _intentCheck;
