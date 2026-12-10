/**
 * Typed engine failures. Callers may catch `EngineError` and branch on `code`.
 * No message text is meant for end users; the UI supplies its own copy.
 */

export type EngineErrorCode =
  | 'SQUARE_OUT_OF_BOUNDS'
  | 'INVALID_SQUARE_NAME'
  | 'INVALID_PIECE_CODE'
  | 'INVALID_BOARD'
  | 'INVALID_RULES_VERSION'
  | 'GAME_OVER'
  | 'NO_PIECE'
  | 'NOT_YOUR_PIECE'
  | 'ILLEGAL_MOVE'
  | 'NOTHING_TO_UNDO'
  | 'INVALID_SERIALIZED_STATE'
  | 'UNSUPPORTED_SERIALIZED_VERSION';

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, detail?: string) {
    super(detail === undefined ? code : `${code}: ${detail}`);
    this.name = 'EngineError';
    this.code = code;
  }
}
