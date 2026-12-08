/**
 * Test-only helpers: readable board fixtures.
 *
 * Characters: '.' empty, 'o' ivory man, 'O' ivory king, 'x' ebony man,
 * 'X' ebony king. Lines are top row first, 12 characters per row.
 */

import { createGeometry, createEmptyBoard } from '../board';
import type { RuleSet } from '../rules';
import { PIECE, type PieceCode } from '../types';

const CHAR_TO_PIECE: Readonly<Record<string, PieceCode>> = {
  '.': PIECE.empty,
  o: PIECE.ivoryMan,
  O: PIECE.ivoryKing,
  x: PIECE.ebonyMan,
  X: PIECE.ebonyKing,
};

const PIECE_TO_CHAR: Readonly<Record<PieceCode, string>> = {
  [PIECE.empty]: '.',
  [PIECE.ivoryMan]: 'o',
  [PIECE.ivoryKing]: 'O',
  [PIECE.ebonyMan]: 'x',
  [PIECE.ebonyKing]: 'X',
};

export function boardFromFixture(rules: RuleSet, lines: readonly string[]): PieceCode[] {
  const geometry = createGeometry(rules);
  if (lines.length !== geometry.size) {
    throw new Error(`fixture needs ${geometry.size} rows, got ${lines.length}`);
  }

  const board = createEmptyBoard(rules);
  lines.forEach((line, row) => {
    if (line.length !== geometry.size) {
      throw new Error(`row ${row} needs ${geometry.size} columns, got ${line.length}`);
    }
    for (let col = 0; col < geometry.size; col += 1) {
      const char = line.charAt(col);
      const piece = CHAR_TO_PIECE[char];
      if (piece === undefined) {
        throw new Error(`unknown fixture character "${char}" at row ${row}, col ${col}`);
      }
      if (!geometry.isPlayableAt(row, col) && piece !== PIECE.empty) {
        throw new Error(`piece on unplayable square at row ${row}, col ${col}`);
      }
      board[geometry.index(row, col)] = piece;
    }
  });

  return board;
}

export function fixtureFromBoard(rules: RuleSet, board: readonly PieceCode[]): string[] {
  const geometry = createGeometry(rules);
  const lines: string[] = [];
  for (let row = 0; row < geometry.size; row += 1) {
    let line = '';
    for (let col = 0; col < geometry.size; col += 1) {
      const piece = board[geometry.index(row, col)] ?? PIECE.empty;
      line += PIECE_TO_CHAR[piece];
    }
    lines.push(line);
  }
  return lines;
}

/** A valid starting fixture for tests that only care about one side of the board. */
export function emptyFixture(rules: RuleSet): string[] {
  return fixtureFromBoard(rules, createEmptyBoard(rules));
}
