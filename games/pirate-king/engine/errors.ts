export type ErrorCode =
  | 'GAME_FINISHED'
  | 'UNKNOWN_PLAYER'
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'ALREADY_BID'
  | 'INVALID_BID'
  | 'CARD_NOT_IN_HAND'
  | 'MUST_FOLLOW_SUIT'
  | 'SCARY_MARY_MODE_REQUIRED'
  | 'INVALID_SCARY_MARY_MODE';

export interface EngineError {
  code: ErrorCode;
  message: string;
}

export type ApplyResult<S> = { ok: true; state: S } | { ok: false; error: EngineError };

const MESSAGES: Record<ErrorCode, string> = {
  GAME_FINISHED: 'The game has already ended.',
  UNKNOWN_PLAYER: 'Player is not seated at this table.',
  WRONG_PHASE: 'That action is not allowed in this phase.',
  NOT_YOUR_TURN: 'It is not your turn to play.',
  ALREADY_BID: 'You have already locked in your bid for this hand.',
  INVALID_BID: 'Bid must be between 0 and the number of cards in this hand.',
  CARD_NOT_IN_HAND: 'That card is not in your hand.',
  MUST_FOLLOW_SUIT: 'You must follow the led suit or play a special card.',
  SCARY_MARY_MODE_REQUIRED: 'Choose whether Scary Mary is played as a Pirate or an Escape.',
  INVALID_SCARY_MARY_MODE: 'Only Scary Mary can declare a Pirate or Escape mode.',
};

export function err<S>(code: ErrorCode): ApplyResult<S> {
  return { ok: false, error: { code, message: MESSAGES[code] } };
}
