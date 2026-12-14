import { render, screen } from '@testing-library/react-native';

import { Piece } from '../components/Piece';
import { PIECE_MIN_DIAMETER, pieceDiameterForCell } from '../pieceLayout';

const REAL_CELL_SIZES = [17, 23, 26, 30, 33, 36, 42, 46] as const;

describe('Piece', () => {
  it('renders an ivory man without a crown', async () => {
    await render(<Piece color="ivory" king={false} size={32} />);

    expect(screen.getByTestId('piece-ivory-man')).toBeOnTheScreen();
    expect(screen.queryByTestId('piece-king-crown')).not.toBeOnTheScreen();
  });

  it('renders an ebony man without a crown', async () => {
    await render(<Piece color="ebony" king={false} size={32} />);

    expect(screen.getByTestId('piece-ebony-man')).toBeOnTheScreen();
    expect(screen.queryByTestId('piece-king-crown')).not.toBeOnTheScreen();
  });

  it.each([
    ['ivory', false, 'piece-ivory-man'],
    ['ivory', true, 'piece-ivory-king'],
    ['ebony', false, 'piece-ebony-man'],
    ['ebony', true, 'piece-ebony-king'],
  ] as const)('renders the %s %s type from side and rank alone', async (color, king, testID) => {
    await render(<Piece color={color} king={king} size={30} />);

    expect(screen.getByTestId(testID)).toBeOnTheScreen();
    expect(screen.queryAllByTestId('piece-king-crown')).toHaveLength(king ? 1 : 0);
  });

  it('turns kings into a crown with three points and leaves men plain', async () => {
    await render(<Piece color="ivory" king size={40} />);

    expect(screen.getByTestId('piece-king-crown')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-king-crown-points')).toBeOnTheScreen();
    expect(screen.queryAllByTestId('piece-crown-point')).toHaveLength(3);
  });

  it('keeps a king recognisable at the smallest board cell size', async () => {
    const diameter = pieceDiameterForCell(17);
    await render(<Piece color="ebony" king size={diameter} />);

    expect(screen.getByTestId('piece-ebony-king')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-king-crown')).toHaveStyle({ width: 6, height: 2 });
  });

  it('centres the body on its square and keeps it circular', async () => {
    const diameter = pieceDiameterForCell(30);
    await render(<Piece color="ivory" king={false} size={diameter} />);

    expect(screen.getByTestId('piece-ivory-man')).toHaveStyle({
      width: diameter,
      height: diameter,
      borderRadius: diameter / 2,
      alignItems: 'center',
      justifyContent: 'center',
    });
  });

  it.each(REAL_CELL_SIZES)('stays inside a %i dp cell and keeps its proportions', async (cell) => {
    const diameter = pieceDiameterForCell(cell);
    await render(<Piece color="ivory" king size={diameter} />);

    expect(diameter).toBeLessThan(cell);
    expect(screen.getByTestId('piece-ivory-king')).toHaveStyle({
      width: diameter,
      height: diameter,
    });
    expect(screen.getByTestId('piece-king-crown')).toBeOnTheScreen();
  });

  it('scales the crown points so they cannot overhang the bar', async () => {
    const diameter = pieceDiameterForCell(17);
    await render(<Piece color="ivory" king size={diameter} />);

    const bar = screen.getByTestId('piece-king-crown');
    const points = screen.queryAllByTestId('piece-crown-point');
    const barWidth = styleValue(bar, 'width');

    expect(points).toHaveLength(3);
    const totalPointWidth = points.reduce((sum, point) => sum + styleValue(point, 'width'), 0);
    expect(totalPointWidth).toBeLessThanOrEqual(barWidth);
  });

  it('draws engraved rings only when they can read', async () => {
    await render(<Piece color="ebony" king={false} size={13} />);

    expect(screen.queryByTestId('piece-engraved-ring')).not.toBeOnTheScreen();
  });

  it('draws both engraved rings at and above the threshold', async () => {
    await render(<Piece color="ebony" king={false} size={14} />);

    expect(screen.getByTestId('piece-engraved-ring')).toBeOnTheScreen();
    expect(screen.getByTestId('piece-engraved-ring-inner')).toBeOnTheScreen();
  });

  it('paints a piece at full strength by default', async () => {
    await render(<Piece color="ivory" king={false} size={30} />);

    expect(screen.getByTestId('piece-ivory-man')).toHaveStyle({ opacity: 1 });
  });

  it('dims a piece awaiting removal without removing it', async () => {
    await render(<Piece color="ivory" king={false} size={30} faded />);

    expect(screen.getByTestId('piece-ivory-man')).toHaveStyle({ opacity: 0.55 });
  });

  it('clamps a degenerate size to the minimum instead of vanishing', async () => {
    await render(<Piece color="ebony" king={false} size={0} />);

    expect(screen.getByTestId('piece-ebony-man')).toHaveStyle({
      width: PIECE_MIN_DIAMETER,
      height: PIECE_MIN_DIAMETER,
    });
  });
});

/** Reads one flattened style value from a rendered element. */
function styleValue(element: { props: { style?: unknown } }, key: string): number {
  const style = element.props.style;
  const flat = Array.isArray(style) ? Object.assign({}, ...style.flat(3)) : style;
  const value = (flat as Record<string, unknown>)[key];
  return typeof value === 'number' ? value : 0;
}

it('uses dark crown ink on Ivory and bright gold on Ebony', async () => {
  const view = await render(<Piece color="ivory" king size={22} />);
  expect(screen.getByTestId('piece-king-crown')).toHaveStyle({ backgroundColor: '#43251A' });
  await view.rerender(<Piece color="ebony" king size={22} />);
  expect(screen.getByTestId('piece-king-crown')).toHaveStyle({ backgroundColor: '#FFD166' });
});
