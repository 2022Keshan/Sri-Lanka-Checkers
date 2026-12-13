import { DEFAULT_RULES, createInitialState } from '@core/index';

import { buildBoardViewModel } from '../viewModel';

describe('buildBoardViewModel', () => {
  it('reads the starting material from the engine state', () => {
    const view = buildBoardViewModel(createInitialState(DEFAULT_RULES));

    expect(view.ivory).toEqual({ remaining: 30, captured: 0 });
    expect(view.ebony).toEqual({ remaining: 30, captured: 0 });
  });

  it('uses the engine geometry for the board size', () => {
    const view = buildBoardViewModel(createInitialState(DEFAULT_RULES));

    expect(view.geometry.size).toBe(12);
    expect(view.geometry.playableCount).toBe(72);
  });

  it('turns ivory first, as the approved rule set requires', () => {
    const state = createInitialState(DEFAULT_RULES);
    const view = buildBoardViewModel(state);

    expect(state.turn).toBe('ivory');
    expect(view.ivory.remaining).toBe(30);
  });
});
