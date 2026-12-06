import { describe, expect, it } from 'vitest';
import { GEM_COLORS } from '../engine/gems';
import { cardKey } from './canonical';
import bigTableJson from './packs/big-table.json';
import { basePack, bigTablePack, packSchema } from './index';

const byLevel = (level: number) => bigTablePack.cards.filter((c) => c.level === level);

describe('big-table card pack (5-7 players)', () => {
  it('passes the pack schema', () => {
    expect(packSchema.safeParse(bigTableJson).success).toBe(true);
  });

  it('adds 70 unique cards (30 L1, 25 L2, 15 L3) on top of basePack', () => {
    expect(bigTablePack.cards).toHaveLength(160);
    expect(byLevel(1)).toHaveLength(70);
    expect(byLevel(2)).toHaveLength(55);
    expect(byLevel(3)).toHaveLength(35);
    expect(bigTablePack.nobles).toHaveLength(10);

    const ids = new Set(bigTablePack.cards.map((c) => c.id));
    expect(ids.size).toBe(160);

    const keys = new Set(bigTablePack.cards.map((c) => cardKey(c)));
    expect(keys.size).toBe(160);
    for (const c of basePack.cards) expect(keys.has(cardKey(c))).toBe(true);
  });

  it('has an even bonus color distribution per level (14 / 11 / 7)', () => {
    for (const [level, perColor] of [
      [1, 14],
      [2, 11],
      [3, 7],
    ] as const) {
      for (const color of GEM_COLORS) {
        expect(byLevel(level).filter((c) => c.bonus === color)).toHaveLength(perColor);
      }
    }
  });
});
