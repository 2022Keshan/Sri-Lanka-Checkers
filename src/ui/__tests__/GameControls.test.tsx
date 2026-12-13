import { fireEvent, render, screen } from '@testing-library/react-native';

import { layout } from '@theme/index';

import { GameControls } from '../components/GameControls';

describe('GameControls', () => {
  it('renders complete labels for all four controls', async () => {
    await render(<GameControls />);

    for (const label of ['Undo', 'Restart', 'Rules', 'Menu']) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
  });

  it('lays the controls out as a two-column grid, not four narrow columns', async () => {
    await render(<GameControls />);

    for (const key of ['undo', 'restart', 'rules', 'menu'] as const) {
      const button = screen.getByTestId(`control-${key}`);
      const style = Object.assign({}, ...(Array.isArray(button.props.style) ? button.props.style : [button.props.style]));

      expect(style.flexBasis).toBe('47%');
      expect(style.minHeight).toBe(layout.minTouchTarget);
    }
  });

  it('keeps labels on one line within the supported font scale', async () => {
    await render(<GameControls />);

    for (const label of ['Undo', 'Restart', 'Rules', 'Menu']) {
      const text = screen.getByText(label);
      expect(text.props.numberOfLines).toBe(1);
      expect(text.props.maxFontSizeMultiplier).toBe(layout.maxFontScale);
    }
  });

  it('disables every control that has no handler', async () => {
    await render(<GameControls />);

    expect(screen.getByTestId('control-undo')).toBeDisabled();
    expect(screen.getByTestId('control-restart')).toBeDisabled();
    expect(screen.getByTestId('control-rules')).toBeDisabled();
    expect(screen.getByTestId('control-menu')).toBeDisabled();
  });

  it('enables and fires a control when a handler is supplied', async () => {
    const onPress = jest.fn();
    await render(
      <GameControls actions={[{ key: 'menu', label: 'Menu', onPress }]} />,
    );

    const button = screen.getByTestId('control-menu');
    expect(button).toBeEnabled();
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
