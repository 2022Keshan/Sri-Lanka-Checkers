import { board, colors, layout, piece, radius, spacing, typography } from '@theme/index';

function brightness(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  return channels.reduce((total, channel) => total + channel, 0);
}

describe('design tokens', () => {
  it('defines the accepted palette, board and piece colours', () => {
    expect(colors.background).toBe('#176B3A');
    expect(colors.accent).toBe('#FFD166');
    expect(board.dark).toBe('#BF783D');
    expect(board.light).toBe('#FFE6AD');
    expect(piece.ivoryBody).toBe('#FFF5DB');
  });

  it('keeps ebony pieces readable on the dark squares', () => {
    // The rim and highlight were lightened in M4.1-R1 so the piece edge reads
    // against the muted green square instead of merging into the board.
    expect(brightness(piece.ebonyRim)).toBeGreaterThan(brightness(piece.ebonyBody));
    expect(brightness(piece.ebonyHighlight)).toBeGreaterThan(brightness(piece.ebonyRim));
    expect(new Set([piece.ebonyBody, piece.ebonyRim, piece.ebonyHighlight]).size).toBe(3);
  });

  it('keeps a single scaling cap and a minimum touch target', () => {
    expect(layout.maxFontScale).toBeGreaterThan(1);
    expect(layout.maxFontScale).toBeLessThanOrEqual(1.5);
    expect(layout.minTouchTarget).toBe(44);
  });

  it('keeps the spacing and radius scales ordered', () => {
    expect(spacing.xs).toBeLessThan(spacing.sm);
    expect(spacing.sm).toBeLessThan(spacing.md);
    expect(spacing.md).toBeLessThan(spacing.lg);
    expect(radius.sm).toBeLessThan(radius.md);
    expect(typography.micro).toBeLessThan(typography.caption);
  });
});
