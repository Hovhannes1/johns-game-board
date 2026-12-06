import type { CardPack } from '../engine/types';
import baseJson from './packs/base.json';
import bigTableJson from './packs/big-table.json';
import { parsePack } from './schema';

/** The base game: 90 development cards and 10 nobles, validated on load. */
export const basePack: CardPack = parsePack(baseJson);

const extraPack = parsePack(bigTableJson);

/** Extended pack for 5-7 player games: base cards + 70 new unique cards. */
export const bigTablePack: CardPack = {
  id: extraPack.id,
  version: extraPack.version,
  name: extraPack.name,
  cards: [...basePack.cards, ...extraPack.cards],
  nobles: basePack.nobles,
};

/** Picks the right card pack for the given player count. */
export const packFor = (playerCount: number): CardPack =>
  playerCount > 4 ? bigTablePack : basePack;

export { packSchema, parsePack } from './schema';
