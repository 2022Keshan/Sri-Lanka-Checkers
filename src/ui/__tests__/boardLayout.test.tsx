import { act, render, screen } from '@testing-library/react-native';

import { PIECE } from '@core/index';

import { BOARD_FRAME_INSET, computeBoardMetrics } from '../boardLayout';
import { BoardSquare } from '../components/BoardSquare';
import { GameBoard } from '../components/GameBoard';
import { geometry } from './boardFixtures';

const PHONES = [
  { label: '320 dp', width: 320, height: 640 },
  { label: '360 dp', width: 360, height: 740 },
  { label: '390 dp', width: 390, height: 844 },
  { label: '412 dp', width: 412, height: 915 },
  { label: '480 dp', width: 480, height: 800 },
  { label: '600 dp', width: 600, height: 900 },
  { label: '768 dp tablet', width: 768, height: 1024 },
  { label: '1024 dp tablet', width: 1024, height: 1366 },
];

describe('computeBoardMetrics', () => {
  it.each(PHONES)('keeps a square board inside a $label viewport', ({ width, height }) => {
    const availableWidth = width - 32;
    const metrics = computeBoardMetrics({
      availableWidth,
      availableHeight: height,
      boardSize: 12,
    });

    expect(metrics.cellSize).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(metrics.cellSize)).toBe(true);
    expect(metrics.side).toBe(metrics.cellSize * 12);
    expect(metrics.side + BOARD_FRAME_INSET * 2).toBeLessThanOrEqual(availableWidth);
  });

  it('caps the board on large tablets instead of filling the screen', () => {
    const metrics = computeBoardMetrics({
      availableWidth: 2000,
      availableHeight: 2000,
      boardSize: 12,
    });

    expect(metrics.side).toBeLessThanOrEqual(560);
    expect(metrics.side).toBe(552);
  });

  it('uses the shorter side when height is constrained', () => {
    const metrics = computeBoardMetrics({
      availableWidth: 900,
      availableHeight: 320,
      boardSize: 12,
    });

    expect(metrics.side).toBe(300);
  });

  it('never produces a fractional or negative cell', () => {
    const metrics = computeBoardMetrics({
      availableWidth: 40,
      availableHeight: 40,
      boardSize: 12,
    });

    expect(Number.isInteger(metrics.cellSize)).toBe(true);
    expect(metrics.cellSize).toBeGreaterThanOrEqual(1);
  });
});

describe('GameBoard sizing', () => {
  it('builds the grid side as an exact multiple of the cell size', async () => {
    await render(<GameBoard board={[]} geometry={geometry} cellSize={26} />);

    expect(screen.getByTestId('game-board').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 312, height: 312 })]),
    );
  });

  it('keeps every cell at the same dimensions', async () => {
    await render(<GameBoard board={[]} geometry={geometry} cellSize={21} />);

    for (const name of ['a12', 'f7', 'l1']) {
      expect(screen.getByTestId(`square-${name}`).props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ width: 21, height: 21 })]),
      );
    }
    expect(screen.getByTestId('square-a12').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: 21 })]),
    );
  });

  it('resizes cleanly to a new cell size', async () => {
    const { rerender } = await render(<GameBoard board={[]} geometry={geometry} cellSize={20} />);

    await act(async () => {
      rerender(<GameBoard board={[]} geometry={geometry} cellSize={31} />);
    });

    expect(screen.getByTestId('game-board').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 372, height: 372 })]),
    );
  });
});

describe('BoardSquare cell sizing', () => {
  it('renders a cell at the supplied width and height', async () => {
    await render(
      <BoardSquare playable piece={PIECE.ivoryMan} cellSize={23} name="l1" />,
    );

    expect(screen.getByTestId('square-l1').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 23, height: 23 })]),
    );
  });
});
