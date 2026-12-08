import {
  colorOf,
  createGeometry,
  createInitialBoard,
  createInitialState,
  isEnemyPiece,
  isKing,
  isMan,
  isOwnPiece,
  pieceAt,
} from '../board';
import { DEFAULT_RULES } from '../rules';
import { PIECE } from '../types';
import { boardFromFixture, emptyFixture, fixtureFromBoard } from './fixtures';

const geometry = createGeometry(DEFAULT_RULES);

describe('initial position', () => {
  it('places 30 pieces per player on the five outer rows', () => {
    const board = createInitialBoard(DEFAULT_RULES);
    let ivory = 0;
    let ebony = 0;

    for (let row = 0; row < geometry.size; row += 1) {
      for (let col = 0; col < geometry.size; col += 1) {
        const piece = pieceAt(board, geometry.index(row, col));
        if (piece === PIECE.empty) {
          continue;
        }
        expect(geometry.isPlayableAt(row, col)).toBe(true);
        if (colorOf(piece) === 'ivory') {
          ivory += 1;
          expect(row).toBeGreaterThanOrEqual(7);
        } else {
          ebony += 1;
          expect(row).toBeLessThanOrEqual(4);
        }
      }
    }

    expect(ivory).toBe(30);
    expect(ebony).toBe(30);
  });

  it('leaves rows 5 and 6 empty', () => {
    const board = createInitialBoard(DEFAULT_RULES);
    for (let col = 0; col < geometry.size; col += 1) {
      expect(pieceAt(board, geometry.index(5, col))).toBe(PIECE.empty);
      expect(pieceAt(board, geometry.index(6, col))).toBe(PIECE.empty);
    }
  });

  it('starts ivory at the bottom with a man on l1', () => {
    const board = createInitialBoard(DEFAULT_RULES);
    expect(pieceAt(board, geometry.parse('l1'))).toBe(PIECE.ivoryMan);
    expect(pieceAt(board, geometry.parse('a12'))).toBe(PIECE.ebonyMan);
    expect(pieceAt(board, geometry.parse('a1'))).toBe(PIECE.empty);
    expect(pieceAt(board, geometry.parse('l12'))).toBe(PIECE.empty);
  });

  it('creates a fresh board on every call', () => {
    const first = createInitialBoard(DEFAULT_RULES);
    const second = createInitialBoard(DEFAULT_RULES);
    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });

  it('starts with ivory to move and an active, frozen state', () => {
    const state = createInitialState(DEFAULT_RULES);
    expect(state.turn).toBe('ivory');
    expect(state.ply).toBe(0);
    expect(state.quietPlies).toBe(0);
    expect(state.captured).toEqual({ ivory: 0, ebony: 0 });
    expect(state.status).toEqual({ kind: 'active' });
    expect(state.history).toEqual([]);
    expect(Object.isFrozen(state)).toBe(true);
    expect(Object.isFrozen(state.board)).toBe(true);
    expect(state.board).toHaveLength(144);
  });
});

describe('piece helpers', () => {
  it('derives colour, rank and ownership', () => {
    expect(colorOf(PIECE.ivoryMan)).toBe('ivory');
    expect(colorOf(PIECE.ivoryKing)).toBe('ivory');
    expect(colorOf(PIECE.ebonyMan)).toBe('ebony');
    expect(colorOf(PIECE.ebonyKing)).toBe('ebony');
    expect(colorOf(PIECE.empty)).toBeNull();

    expect(isMan(PIECE.ivoryMan)).toBe(true);
    expect(isKing(PIECE.ivoryMan)).toBe(false);
    expect(isKing(PIECE.ebonyKing)).toBe(true);
    expect(isMan(PIECE.ebonyKing)).toBe(false);

    expect(isOwnPiece(PIECE.ivoryMan, 'ivory')).toBe(true);
    expect(isOwnPiece(PIECE.ivoryMan, 'ebony')).toBe(false);
    expect(isEnemyPiece(PIECE.ivoryMan, 'ebony')).toBe(true);
    expect(isEnemyPiece(PIECE.empty, 'ebony')).toBe(false);
  });
});

describe('fixture helpers', () => {
  it('round-trips the starting position', () => {
    const board = createInitialBoard(DEFAULT_RULES);
    const lines = fixtureFromBoard(DEFAULT_RULES, board);
    expect(lines).toHaveLength(12);
    expect(lines[0]).toBe('x.x.x.x.x.x.');
    expect(lines[11]).toBe('.o.o.o.o.o.o');
    expect(boardFromFixture(DEFAULT_RULES, lines)).toEqual(board);
  });

  it('rejects pieces on unplayable squares', () => {
    const lines = emptyFixture(DEFAULT_RULES);
    const broken = lines.map((line, index) =>
      index === 0 ? `${line.charAt(0)}x${line.slice(2)}` : line,
    );
    expect(() => boardFromFixture(DEFAULT_RULES, broken)).toThrow(/unplayable/);
  });

  it('rejects wrong dimensions and unknown characters', () => {
    expect(() => boardFromFixture(DEFAULT_RULES, ['....'])).toThrow(/12 rows/);
    const lines = emptyFixture(DEFAULT_RULES);
    expect(() => boardFromFixture(DEFAULT_RULES, ['z'.repeat(12), ...lines.slice(1)])).toThrow(
      /unknown fixture character/,
    );
  });
});
