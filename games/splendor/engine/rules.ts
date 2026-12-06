import type { RuleSet } from './types';

/** Base-game rules (section 2 of the spec). */
export const BASE_RULES: Readonly<RuleSet> = Object.freeze({
  minPlayers: 2,
  maxPlayers: 7,
  targetPoints: 15,
  maxTokens: 10,
  maxReserved: 3,
  takeTwoMinSupply: 4,
  marketSize: 4,
  goldByPlayers: Object.freeze({ 2: 5, 3: 5, 4: 5, 5: 6, 6: 7, 7: 8 }),
  gemTokensByPlayers: Object.freeze({ 2: 4, 3: 5, 4: 7, 5: 9, 6: 10, 7: 11 }),
  noblesByPlayers: Object.freeze({ 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8 }),
});

/** The most different colors a TAKE_THREE action can take. */
export const TAKE_DIFFERENT_MAX = 3;

export function resolveRules(overrides: Partial<RuleSet> | undefined): RuleSet {
  return {
    ...BASE_RULES,
    ...overrides,
    goldByPlayers: { ...BASE_RULES.goldByPlayers, ...overrides?.goldByPlayers },
    gemTokensByPlayers: { ...BASE_RULES.gemTokensByPlayers, ...overrides?.gemTokensByPlayers },
    noblesByPlayers: { ...BASE_RULES.noblesByPlayers, ...overrides?.noblesByPlayers },
  };
}
