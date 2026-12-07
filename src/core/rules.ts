/**
 * Approved rule set for Sri Lanka Checkers (v1.0.0).
 *
 * Source: docs/GAME_RULES.md, approved 2026-12-07.
 * This module contains configuration only. No move generation, capture
 * resolution or win detection belongs here; those arrive with M3.
 *
 * Do not change a value without incrementing RULE_SET_VERSION and updating
 * docs/GAME_RULES.md in the same commit.
 */

export const RULE_SET_VERSION = '1.0.0';

/** Fixed geometry of the board. */
export interface BoardRules {
  readonly size: 12;
  readonly playableSquares: 72;
  readonly playableSquareColour: 'dark';
  readonly notation: 'algebraic';
}

/** Starting material and how ordinary pieces move. */
export interface PieceRules {
  readonly piecesPerPlayer: 30;
  readonly startingRowsPerPlayer: 5;
  readonly menMoveBackwards: false;
  readonly menCaptureBackwards: true;
}

/** Compulsory-capture policy. */
export interface CaptureRules {
  readonly compulsory: true;
  readonly longestChainRequired: false;
  readonly chainMustContinue: true;
  readonly removeCapturedAtEndOfChain: true;
  readonly samePieceMayBeJumpedTwice: false;
}

/** Promotion to Dama (King). */
export interface PromotionRules {
  readonly promotesDuringChain: false;
  readonly requiresTurnEndOnLastRow: true;
}

/** Flying King behaviour. */
export interface KingRules {
  readonly flying: true;
  readonly mayChangeDirectionBetweenJumps: true;
  readonly landsAnywhereBeyondCapture: true;
}

/** Game endings and draw conditions. */
export interface EndRules {
  readonly lossWhenNoPieces: true;
  readonly lossWhenNoLegalMove: true;
  /** Moves by each side without a capture or a man move before a draw. */
  readonly drawAfterQuietMovesPerSide: 25;
  readonly immediateKingVsKingDraw: true;
  readonly threefoldRepetitionDraw: false;
}

/** Presentation and table conventions that are part of the rule set. */
export interface InteractionRules {
  readonly firstMove: 'bottom-player';
  readonly boardOrientation: 'bottom-right-to-top-left';
  readonly explainIllegalMoves: true;
  readonly undo: 'unlimited';
  readonly clock: 'none';
}

export interface RuleSet {
  readonly version: string;
  readonly board: BoardRules;
  readonly pieces: PieceRules;
  readonly captures: CaptureRules;
  readonly promotion: PromotionRules;
  readonly kings: KingRules;
  readonly endings: EndRules;
  readonly interaction: InteractionRules;
}

export const DEFAULT_RULES: RuleSet = Object.freeze({
  version: RULE_SET_VERSION,
  board: Object.freeze<BoardRules>({
    size: 12,
    playableSquares: 72,
    playableSquareColour: 'dark',
    notation: 'algebraic',
  }),
  pieces: Object.freeze<PieceRules>({
    piecesPerPlayer: 30,
    startingRowsPerPlayer: 5,
    menMoveBackwards: false,
    menCaptureBackwards: true,
  }),
  captures: Object.freeze<CaptureRules>({
    compulsory: true,
    longestChainRequired: false,
    chainMustContinue: true,
    removeCapturedAtEndOfChain: true,
    samePieceMayBeJumpedTwice: false,
  }),
  promotion: Object.freeze<PromotionRules>({
    promotesDuringChain: false,
    requiresTurnEndOnLastRow: true,
  }),
  kings: Object.freeze<KingRules>({
    flying: true,
    mayChangeDirectionBetweenJumps: true,
    landsAnywhereBeyondCapture: true,
  }),
  endings: Object.freeze<EndRules>({
    lossWhenNoPieces: true,
    lossWhenNoLegalMove: true,
    drawAfterQuietMovesPerSide: 25,
    immediateKingVsKingDraw: true,
    threefoldRepetitionDraw: false,
  }),
  interaction: Object.freeze<InteractionRules>({
    firstMove: 'bottom-player',
    boardOrientation: 'bottom-right-to-top-left',
    explainIllegalMoves: true,
    undo: 'unlimited',
    clock: 'none',
  }),
});
