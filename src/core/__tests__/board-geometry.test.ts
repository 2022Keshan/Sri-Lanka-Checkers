import { createGeometry } from '../board';
import { EngineError } from '../errors';
import { DEFAULT_RULES } from '../rules';
import type { Square } from '../types';

const geometry = createGeometry(DEFAULT_RULES);

describe('board geometry', () => {
  it('is 12x12 with 144 squares and 72 playable', () => {
    expect(geometry.size).toBe(12);
    expect(geometry.squareCount).toBe(144);
    expect(geometry.playableCount).toBe(72);
  });

  it('maps every row and column to a unique index and back', () => {
    const seen = new Set<number>();
    for (let row = 0; row < geometry.size; row += 1) {
      for (let col = 0; col < geometry.size; col += 1) {
        const square = geometry.index(row, col);
        expect(geometry.rowOf(square)).toBe(row);
        expect(geometry.colOf(square)).toBe(col);
        expect(square).toBe(row * geometry.size + col);
        seen.add(square);
      }
    }
    expect(seen.size).toBe(144);
  });

  it('rejects out-of-bounds and non-integer indices', () => {
    expect(() => geometry.index(-1, 0)).toThrow(EngineError);
    expect(() => geometry.index(0, 12)).toThrow(EngineError);
    expect(() => geometry.index(1.5, 0)).toThrow(EngineError);
    expect(geometry.maybeIndex(0, 11)).toBe(11);
    expect(geometry.maybeIndex(12, 0)).toBeNull();
  });

  it('marks 72 squares playable, including the main diagonal', () => {
    let playable = 0;
    for (let row = 0; row < geometry.size; row += 1) {
      for (let col = 0; col < geometry.size; col += 1) {
        const square = geometry.index(row, col);
        expect(geometry.isPlayable(square)).toBe((row + col) % 2 === 0);
        if (geometry.isPlayable(square)) {
          playable += 1;
        }
      }
    }
    expect(playable).toBe(72);

    for (let i = 0; i < geometry.size; i += 1) {
      expect(geometry.isPlayable(geometry.index(i, i))).toBe(true);
    }
  });

  it('names corners exactly as documented', () => {
    expect(geometry.name(geometry.parse('a1'))).toBe('a1');
    expect(geometry.name(geometry.parse('l1'))).toBe('l1');
    expect(geometry.name(geometry.parse('a12'))).toBe('a12');
    expect(geometry.name(geometry.parse('l12'))).toBe('l12');
    expect(geometry.name(geometry.parse('f7'))).toBe('f7');
  });

  it('puts a1 at row 11 col 0 and l12 at row 0 col 11', () => {
    const a1 = geometry.parse('a1');
    const l12 = geometry.parse('l12');
    expect(geometry.rowOf(a1)).toBe(11);
    expect(geometry.colOf(a1)).toBe(0);
    expect(a1).toBe(132);
    expect(geometry.rowOf(l12)).toBe(0);
    expect(geometry.colOf(l12)).toBe(11);
    expect(l12).toBe(11);
    expect(geometry.parse('f7')).toBe(65);
  });

  it('classifies the physical corners by colour', () => {
    expect(geometry.isPlayable(geometry.parse('l1'))).toBe(true);
    expect(geometry.isPlayable(geometry.parse('a1'))).toBe(false);
    expect(geometry.isPlayable(geometry.parse('a12'))).toBe(true);
    expect(geometry.isPlayable(geometry.parse('l12'))).toBe(false);
  });

  it('round-trips every algebraic name', () => {
    const names = new Set<string>();
    for (let row = 0; row < geometry.size; row += 1) {
      for (let col = 0; col < geometry.size; col += 1) {
        const square: Square = geometry.index(row, col);
        const name = geometry.name(square);
        expect(geometry.parse(name)).toBe(square);
        names.add(name);
      }
    }
    expect(names.size).toBe(144);
  });

  it('rejects malformed names instead of guessing', () => {
    for (const bad of ['', 'a0', 'm1', 'a13', 'A1', ' a1', 'a1 ', '1a', 'aa']) {
      expect(() => geometry.parse(bad)).toThrow(EngineError);
    }
  });
});
