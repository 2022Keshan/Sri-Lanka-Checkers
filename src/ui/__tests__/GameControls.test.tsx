import { fireEvent, render, screen } from '@testing-library/react-native';

import { layout } from '@theme/index';

import { GameControls } from '../components/GameControls';

describe('GameControls', () => {
  it('renders complete labels for all five controls', async () => {
    await render(<GameControls />);

    for (const label of ['Undo', 'Restart', 'Rules', 'Mute sound', 'Menu']) {
      expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
    }
  });

  it('lays the controls out as compact touch targets', async () => {
    await render(<GameControls />);

    for (const key of ['undo', 'restart', 'rules', 'sound', 'menu'] as const) {
      const button = screen.getByTestId(`control-${key}`);
      const style = Object.assign(
        {},
        ...(Array.isArray(button.props.style) ? button.props.style : [button.props.style]),
      );

      expect(style.width).toBeGreaterThanOrEqual(layout.minTouchTarget);
      expect(style.minHeight).toBe(layout.minTouchTarget);
    }
  });

  it('keeps accessible labels on icon-only buttons', async () => {
    await render(<GameControls />);

    for (const label of ['Undo', 'Restart', 'Rules', 'Mute sound', 'Menu']) {
      const text = screen.getByRole('button', { name: label });
      expect(text.props.accessibilityLabel).toBe(label);
      expect(screen.queryByText(label)).toBeNull();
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
    await render(<GameControls actions={[{ key: 'menu', label: 'Menu', onPress }]} />);

    const button = screen.getByTestId('control-menu');
    expect(button).toBeEnabled();
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

it('fits five icons on a compact phone and wraps below their combined width', async () => {
  await render(<GameControls />);
  const toolbar = screen.getByTestId('toolbar');
  expect(toolbar).toHaveStyle({ flexDirection: 'row', flexWrap: 'wrap' });
  const icons = screen.getAllByTestId(/^control-icon-/);
  expect(icons).toHaveLength(5);
  expect(icons.length * 48 + 4 * toolbar.props.style.gap).toBeLessThanOrEqual(314);
  expect(screen.getByTestId('control-sound')).toBeDisabled();
});
