import { render, screen } from '@testing-library/react-native';

import { Piece } from '../components/Piece';

describe('Piece', () => {
  it('renders an ivory man without a crown', async () => {
    await render(<Piece color="ivory" king={false} size={32} />);

    expect(screen.getByTestId('piece-ivory-man')).toBeOnTheScreen();
    expect(screen.queryByTestId('piece-king-crown')).not.toBeOnTheScreen();
  });

  it('renders an ebony man without a crown', async () => {
    await render(<Piece color="ebony" king={false} size={32} />);

    expect(screen.getByTestId('piece-ebony-man')).toBeOnTheScreen();
  });

  it('marks kings with a crown so they differ from men by shape, not only colour', async () => {
    await render(<Piece color="ivory" king size={40} />);

    expect(screen.getByTestId('piece-ivory-king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-king-crown')).toBeOnTheScreen();
  });

  it('keeps a king recognisable at small cell sizes', async () => {
    await render(<Piece color="ebony" king size={18} />);

    expect(screen.getByTestId('piece-ebony-king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-king-crown')).toBeOnTheScreen();
  });
});
