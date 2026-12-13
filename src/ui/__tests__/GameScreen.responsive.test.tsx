import { render, screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { DEFAULT_RULES, createInitialState } from '@core/index';
import { layout, spacing } from '@theme/index';

import { BOARD_FRAME_INSET } from '../boardLayout';
import { GameScreen } from '../screens/GameScreen';

const state = createInitialState(DEFAULT_RULES);

const REFERENCE_DEVICES = [
  { label: '320 dp compact phone', width: 320, height: 640 },
  { label: '360 dp phone', width: 360, height: 740 },
  { label: '390 dp phone', width: 390, height: 844 },
  { label: '412 dp phone', width: 412, height: 915 },
  { label: '480 dp large phone', width: 480, height: 800 },
  { label: '600 dp phablet', width: 600, height: 900 },
  { label: '768 dp tablet', width: 768, height: 1024 },
  { label: '1024 dp tablet', width: 1024, height: 1366 },
  { label: 'short landscape-ish viewport', width: 640, height: 420 },
];

function expectedBoardSide(width: number, height: number): number {
  const available =
    Math.min(width - spacing.md * 2 - spacing.xs * 2, height * 0.5, layout.boardMaxWidth) -
    BOARD_FRAME_INSET * 2;
  return Math.floor(available / 12) * 12;
}

/**
 * Simulated layout checks only. These assert the component contract and the
 * computed board size; they cannot prove the absence of visual clipping on a
 * physical device, which needs a device pass.
 */
describe('GameScreen responsive contract', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(REFERENCE_DEVICES)('keeps a square board at $label', async ({ width, height }) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      width,
      height,
      scale: 2,
      fontScale: 1,
    });

    await render(<GameScreen state={state} />);

    const boardView = screen.getByTestId('game-board');
    const board = within(boardView);
    const flatStyle = Object.assign({}, ...(Array.isArray(boardView.props.style) ? boardView.props.style : [boardView.props.style]));
    expect(flatStyle.width).toBe(flatStyle.height);
    expect(flatStyle.width % 12).toBe(0);
    expect(flatStyle.width).toBeGreaterThan(0);
    expect(flatStyle.width).toBeLessThanOrEqual(Math.min(width, layout.boardMaxWidth));
    expect(screen.getAllByTestId(/^square-/)).toHaveLength(144);
    expect(screen.getAllByTestId(/^board-row-/)).toHaveLength(12);
    expect(board.getAllByTestId('piece-ivory-man')).toHaveLength(30);
    expect(board.getAllByTestId('piece-ebony-man')).toHaveLength(30);
  });

  it.each(REFERENCE_DEVICES)('keeps every label complete at $label', async ({ width, height }) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      width,
      height,
      scale: 2,
      fontScale: 1.4,
    });

    await render(<GameScreen state={state} />);

    expect(screen.getByText('YOUR TURN')).toBeOnTheScreen();
    expect(screen.getByText('WAITING')).toBeOnTheScreen();
    for (const label of ['Undo', 'Restart', 'Rules', 'Menu']) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.getByText('SRI LANKA')).toBeOnTheScreen();
    expect(screen.getByText('Checkers')).toBeOnTheScreen();
  });
});
