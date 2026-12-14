import {
  CROWN_MAX_OFFSET,
  PIECE_MIN_DIAMETER,
  PIECE_RING_MIN_DIAMETER,
  computePieceMetrics,
  pieceDiameterForCell,
} from '../pieceLayout';

const REAL_CELL_SIZES = [17, 23, 26, 30, 33, 36, 42, 46] as const;

describe('computePieceMetrics', () => {
  it('rounds the requested diameter to whole logical pixels', () => {
    expect(computePieceMetrics(18.4).diameter).toBe(18);
    expect(computePieceMetrics(18.6).diameter).toBe(19);
  });

  it('never paints a piece smaller than the minimum', () => {
    expect(computePieceMetrics(0).diameter).toBe(PIECE_MIN_DIAMETER);
    expect(computePieceMetrics(-12).diameter).toBe(PIECE_MIN_DIAMETER);
    expect(computePieceMetrics(3).diameter).toBe(PIECE_MIN_DIAMETER);
  });

  it('keeps every ring, core and crown inside the body', () => {
    for (let size = PIECE_MIN_DIAMETER; size <= 60; size += 1) {
      const metrics = computePieceMetrics(size);
      const { diameter } = metrics;

      expect(metrics.rimWidth).toBeGreaterThanOrEqual(1);
      expect(metrics.ringOuter).toBeLessThan(diameter);
      expect(metrics.ringInner).toBeLessThan(metrics.ringOuter);
      expect(metrics.coreSize).toBeLessThan(metrics.ringInner);
      expect(metrics.edgeLightSize).toBeLessThan(diameter);
      expect(metrics.crownWidth).toBeLessThan(diameter - metrics.rimWidth * 2);
      expect(metrics.crownWidth).toBeGreaterThanOrEqual(2);
    }
  });

  it('scales proportionally across every real board cell size', () => {
    for (const cellSize of REAL_CELL_SIZES) {
      const diameter = pieceDiameterForCell(cellSize);
      const metrics = computePieceMetrics(diameter);

      expect(metrics.diameter).toBe(diameter);
      expect(metrics.ringOuter / diameter).toBeCloseTo(0.72, 1);
      expect(metrics.coreSize / diameter).toBeCloseTo(0.3, 1);
      expect(metrics.crownWidth / diameter).toBeCloseTo(0.38, 1);
      expect(metrics.rimWidth / diameter).toBeCloseTo(0.07, 1);
    }
  });

  it('hides the engraving below the legibility threshold and shows it above', () => {
    expect(PIECE_RING_MIN_DIAMETER).toBe(14);
    expect(computePieceMetrics(13).showRings).toBe(false);
    expect(computePieceMetrics(14).showRings).toBe(true);
    expect(computePieceMetrics(46).showRings).toBe(true);
  });

  it('keeps the three crown points inside the crown bar at every size', () => {
    for (let size = PIECE_MIN_DIAMETER; size <= 60; size += 1) {
      const metrics = computePieceMetrics(size);

      expect(metrics.crownPointWidth).toBeGreaterThanOrEqual(1);
      expect(metrics.crownPointWidth * 3).toBeLessThanOrEqual(metrics.crownWidth);
    }
  });

  it('keeps the crown offset small and positive', () => {
    for (let size = PIECE_MIN_DIAMETER; size <= 60; size += 1) {
      const metrics = computePieceMetrics(size);

      expect(metrics.crownOffset).toBeGreaterThanOrEqual(1);
      expect(metrics.crownOffset).toBeLessThanOrEqual(CROWN_MAX_OFFSET);
    }
  });

  it('returns whole pixels for every painted sub-element', () => {
    const metrics = computePieceMetrics(31);

    for (const key of [
      'diameter',
      'rimWidth',
      'ringOuter',
      'ringInner',
      'coreSize',
      'crownWidth',
      'crownBarHeight',
      'crownStud',
      'crownPointWidth',
      'crownOffset',
      'edgeLightBorder',
      'ringOuterBorder',
      'ringInnerBorder',
    ] as const) {
      expect(Number.isInteger(metrics[key])).toBe(true);
    }
  });
});

describe('pieceDiameterForCell', () => {
  it('uses the shared piece scale and leaves a wooden margin', () => {
    for (const cellSize of REAL_CELL_SIZES) {
      const diameter = pieceDiameterForCell(cellSize);

      expect(diameter).toBe(Math.round(cellSize * 0.86));
      expect(diameter).toBeLessThan(cellSize);
    }
  });

  it('never exceeds the cell even with an oversized scale token', () => {
    expect(pieceDiameterForCell(30, 1.4)).toBe(28);
    expect(pieceDiameterForCell(30, 2)).toBe(28);
  });

  it('accepts a token override for design experiments', () => {
    expect(pieceDiameterForCell(40, 0.5)).toBe(20);
  });

  it('falls back to the minimum diameter for very small cells', () => {
    expect(pieceDiameterForCell(6)).toBe(PIECE_MIN_DIAMETER);
  });
});
