import { fireEvent, screen } from '@testing-library/react-native';

/**
 * Taps a board square and awaits RNTL's async press handling, so the next tap or
 * render in the same test starts from a settled act scope.
 */
export async function pressSquare(name: string): Promise<void> {
  await fireEvent.press(screen.getByTestId(`square-${name}`));
}
