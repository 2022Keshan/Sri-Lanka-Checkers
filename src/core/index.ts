/**
 * Public entry point for the core engine (M3.6).
 *
 * UI and state code should import from `@core` (or `src/core`) only, never
 * from individual implementation modules. Internal helpers stay private.
 */

export { createEngine, type CheckersEngine } from './engine';

export {
  colorOf,
  createEmptyBoard,
  createGeometry,
  createInitialBoard,
  createInitialState,
  isEnemyPiece,
  isKing,
  isMan,
  isOwnPiece,
  pieceAt,
  pieceCode,
  type BoardGeometry,
} from './board';

export {
  generateMoves,
  hasCaptureAvailable,
  legalMoves,
  legalMovesFrom,
} from './movegen';

export { isLegalMove, moveKey } from './validation';

export { applyMove, canUndo, undo } from './apply';

export { opponent, statusOf } from './status';

export {
  deserialize,
  serialize,
  SERIALIZATION_FORMAT,
  SERIALIZATION_VERSION,
} from './serialize';

export {
  PIECE,
  type Color,
  type GameState,
  type GameStatus,
  type Move,
  type PieceCode,
  type PositionSnapshot,
  type Square,
} from './types';

export {
  DEFAULT_RULES,
  RULE_SET_VERSION,
  type BoardRules,
  type CaptureRules,
  type EndRules,
  type InteractionRules,
  type KingRules,
  type PieceRules,
  type PromotionRules,
  type RuleSet,
} from './rules';

export { EngineError, type EngineErrorCode } from './errors';
