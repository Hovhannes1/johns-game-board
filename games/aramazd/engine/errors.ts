export const ERROR_MESSAGES = {
  GAME_FINISHED: 'The game has already finished.',
  UNKNOWN_PLAYER: 'Player is not seated at this table.',
  NOT_YOUR_TURN: 'It is not your turn.',
  CANNOT_PASS_ON_LEAD: 'You must play at least one card to start a round.',
  EMPTY_PLAY: 'Select at least one card to play.',
  DUPLICATE_CARDS: 'Cannot play duplicate cards.',
  CARD_NOT_IN_HAND: 'One or more selected cards are not in your hand.',
  INVALID_LEAD:
    'Play 1 card to start the round (or all your cards if they share one colour or number).',
  WRONG_CARD_COUNT: 'Play the same number of cards as the middle set, or one more.',
  CARDS_MUST_MATCH: 'Multiple played cards must all share the same number or the same colour.',
  VALUE_TOO_LOW: 'Your set must have a higher value than the current set in the middle.',
  UNEXPECTED_PICKUP: 'Do not pick up a card when starting a round or emptying your hand.',
  PICKUP_REQUIRED: 'Choose one card from the middle to pick up.',
  INVALID_PICKUP: 'You must pick up one of the cards currently in the middle.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export interface EngineError {
  code: ErrorCode;
  message: string;
}

export type ApplyResult<T> = { ok: true; state: T } | { ok: false; error: EngineError };

export function err<T = never>(code: ErrorCode): ApplyResult<T> {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}
