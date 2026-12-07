import { DEFAULT_RULES, RULE_SET_VERSION } from '../rules';

describe('DEFAULT_RULES', () => {
  it('matches the approved 12x12 board', () => {
    expect(DEFAULT_RULES.board.size).toBe(12);
    expect(DEFAULT_RULES.board.playableSquares).toBe(72);
    expect(DEFAULT_RULES.board.playableSquareColour).toBe('dark');
    expect(DEFAULT_RULES.pieces.piecesPerPlayer).toBe(30);
    expect(DEFAULT_RULES.pieces.startingRowsPerPlayer).toBe(5);
  });

  it('records forward-only men that may capture backwards', () => {
    expect(DEFAULT_RULES.pieces.menMoveBackwards).toBe(false);
    expect(DEFAULT_RULES.pieces.menCaptureBackwards).toBe(true);
  });

  it('records compulsory capture without the maximum-capture rule', () => {
    expect(DEFAULT_RULES.captures.compulsory).toBe(true);
    expect(DEFAULT_RULES.captures.longestChainRequired).toBe(false);
    expect(DEFAULT_RULES.captures.chainMustContinue).toBe(true);
    expect(DEFAULT_RULES.captures.samePieceMayBeJumpedTwice).toBe(false);
  });

  it('does not promote during a capture chain', () => {
    expect(DEFAULT_RULES.promotion.promotesDuringChain).toBe(false);
    expect(DEFAULT_RULES.promotion.requiresTurnEndOnLastRow).toBe(true);
  });

  it('uses freely turning flying kings', () => {
    expect(DEFAULT_RULES.kings.flying).toBe(true);
    expect(DEFAULT_RULES.kings.mayChangeDirectionBetweenJumps).toBe(true);
    expect(DEFAULT_RULES.kings.landsAnywhereBeyondCapture).toBe(true);
  });

  it('ends the game on no pieces or no legal move', () => {
    expect(DEFAULT_RULES.endings.lossWhenNoPieces).toBe(true);
    expect(DEFAULT_RULES.endings.lossWhenNoLegalMove).toBe(true);
  });

  it('draws after 25 quiet moves per side and on king versus king', () => {
    expect(DEFAULT_RULES.endings.drawAfterQuietMovesPerSide).toBe(25);
    expect(DEFAULT_RULES.endings.immediateKingVsKingDraw).toBe(true);
    expect(DEFAULT_RULES.endings.threefoldRepetitionDraw).toBe(false);
  });

  it('is geometrically consistent: 5 rows x 6 dark squares = 30 pieces', () => {
    const darkSquaresPerRow = DEFAULT_RULES.board.size / 2;

    expect(DEFAULT_RULES.board.playableSquares).toBe(
      DEFAULT_RULES.board.size * darkSquaresPerRow,
    );
    expect(DEFAULT_RULES.pieces.piecesPerPlayer).toBe(
      DEFAULT_RULES.pieces.startingRowsPerPlayer * darkSquaresPerRow,
    );
  });

  it('is frozen, including every section', () => {
    expect(Object.isFrozen(DEFAULT_RULES)).toBe(true);
    expect(Object.isFrozen(DEFAULT_RULES.board)).toBe(true);
    expect(Object.isFrozen(DEFAULT_RULES.captures)).toBe(true);
    expect(Object.isFrozen(DEFAULT_RULES.endings)).toBe(true);
  });

  it('carries the approved version', () => {
    expect(DEFAULT_RULES.version).toBe(RULE_SET_VERSION);
    expect(RULE_SET_VERSION).toBe('1.0.0');
  });
});
