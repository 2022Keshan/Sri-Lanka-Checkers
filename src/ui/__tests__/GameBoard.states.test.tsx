import { render, screen, within } from '@testing-library/react-native';

import { GameBoard } from '../components/GameBoard';
import { MIDGAME, boardWith, geometry } from './boardFixtures';

/** Visual-state contract: states are supplied, never derived, by the board. */
describe('GameBoard visual states', () => {
  it('renders without any optional state by default', async () => {
    await render(<GameBoard board={boardWith(MIDGAME)} geometry={geometry} cellSize={20} />);

    expect(screen.getByLabelText('l1, dark square, ivory man')).toBeOnTheScreen();
    expect(screen.getByLabelText('g6, dark square, empty')).toBeOnTheScreen();
  });

  it('marks a selected square', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{ 143: 'selected' }}
      />,
    );

    expect(screen.getByLabelText('l1, dark square, ivory man, selected')).toBeOnTheScreen();
  });

  it('marks a selectable piece', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{ [geometry.parse('d5')]: 'selectable' }}
      />,
    );

    expect(screen.getByLabelText('d5, dark square, ivory king, selectable')).toBeOnTheScreen();
  });

  it('marks legal and capture destinations', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{
          [geometry.parse('g6')]: 'legal-destination',
          [geometry.parse('f7')]: 'capture-destination',
        }}
      />,
    );

    expect(screen.getByLabelText('g6, dark square, empty, legal destination')).toBeOnTheScreen();
    expect(screen.getByLabelText('f7, dark square, empty, capture destination')).toBeOnTheScreen();
  });

  it('marks compulsory captures and active capture chains', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{
          [geometry.parse('d5')]: 'compulsory-capture',
          [geometry.parse('g4')]: 'capture-chain',
        }}
      />,
    );

    expect(screen.getByLabelText('d5, dark square, ivory king, compulsory capture')).toBeOnTheScreen();
    expect(screen.getByLabelText('g4, dark square, ivory man, active capture chain')).toBeOnTheScreen();
  });

  it('dims a piece awaiting removal without removing it', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={30}
        highlights={{ [geometry.parse('b5')]: 'pending-removal' }}
      />,
    );

    const square = screen.getByTestId('square-b5');
    expect(screen.getByLabelText('b5, dark square, ivory man, awaiting removal')).toBeOnTheScreen();
    const piece = within(square).getByTestId('piece-ivory-man');
    expect(piece.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ opacity: 0.55 })]),
    );
  });

  it('marks previous-move origin and destination', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{
          [geometry.parse('a12')]: 'previous-origin',
          [geometry.parse('l1')]: 'previous-destination',
        }}
      />,
    );

    expect(
      screen.getByLabelText('a12, dark square, ebony king, previous move origin'),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('l1, dark square, ivory man, previous move destination'),
    ).toBeOnTheScreen();
  });

  it('keeps the legacy last-move state readable', async () => {
    await render(
      <GameBoard
        board={boardWith(MIDGAME)}
        geometry={geometry}
        cellSize={20}
        highlights={{ [geometry.parse('g4')]: 'last-move' }}
      />,
    );

    expect(screen.getByLabelText('g4, dark square, ivory man, previous move')).toBeOnTheScreen();
  });
});
