/**
 * Design tokens for Sri Lanka Checkers (M4.1).
 *
 * This file is the single source of visual truth. Components must read colours,
 * spacing, radii, type and piece styling from here; no component may hard-code a
 * colour or spacing literal.
 *
 * The palette is a proposal for visual review, not a permanent theme. Deep
 * forest green carries the Sri Lankan board-game heritage, cream squares and
 * ivory pieces give contrast, and bronze accents mark selection and promotion.
 */

import { Platform } from 'react-native';

/**
 * Semantic colours for surfaces, text and accents.
 * Keys kept from M1 so existing screens continue to compile unchanged.
 */
export const colors = {
  background: '#0A1712',
  backgroundDeep: '#06100C',
  surface: '#11221A',
  surfaceRaised: '#172C22',
  border: '#27402F',
  text: '#F4EEE0',
  textMuted: '#93A79A',
  accent: '#C9A25A',
  accentMuted: '#5A4726',
  danger: '#B4544A',
  success: '#6E9B78',
} as const;

/** Board-specific colours. Playable squares are muted green, the rest cream. */
export const board = {
  frame: '#1E3327',
  frameEdge: '#3B573F',
  dark: '#4C6F55',
  darkAlt: '#456650',
  light: '#E7DCC3',
  lightAlt: '#DDD1B5',
  line: 'rgba(10, 23, 18, 0.28)',
  highlight: 'rgba(201, 162, 90, 0.22)',
  lastMove: 'rgba(201, 162, 90, 0.16)',
  destinationDot: 'rgba(244, 238, 224, 0.72)',
  shadow: 'rgba(0, 0, 0, 0.45)',
} as const;

/** Piece body, rim and detail colours for both sides. */
export const piece = {
  ivoryBody: '#F6EEDA',
  ivoryRim: '#C9BB9C',
  ivoryHighlight: '#FFFCF4',
  ivoryShadow: '#B5A588',
  ebonyBody: '#24211D',
  ebonyRim: '#4A443B',
  ebonyHighlight: '#5F574B',
  ebonyShadow: '#000000',
  crown: '#C9A25A',
} as const;

/** Spacing scale in logical pixels. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Corner radii. */
export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

/** Type sizes. */
export const typography = {
  display: 32,
  title: 34,
  heading: 20,
  subtitle: 15,
  body: 15,
  label: 13,
  caption: 12,
  micro: 10,
} as const;

/**
 * Font families. A serif display face gives the heritage feel; body text stays
 * on the platform sans face for small-size legibility.
 */
export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
} as const;

/** Border widths. */
export const border = {
  hairline: 1,
  thin: 2,
  heavy: 4,
} as const;

/** Layered shadows. Kept small: the board should carry the page, not the chrome. */
export const elevation = {
  panel: {
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  board: {
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  piece: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

/** Layout constants that are about composition rather than spacing. */
export const layout = {
  /** The board never grows wider than this on tablets. */
  boardMaxWidth: 560,
  /** Fraction of the cell a piece occupies, leaving a visible square margin. */
  pieceScale: 0.78,
  /** Minimum comfortable touch target outside the board. */
  minTouchTarget: 44,
  /**
   * Cap for user font scaling on compact chrome (labels, badges, controls).
   * Scaling is never disabled; it is bounded so single-word labels keep fitting.
   */
  maxFontScale: 1.4,
} as const;

/** Aggregated theme, handy for tests and future theming. */
export const theme = {
  colors,
  board,
  piece,
  spacing,
  radius,
  typography,
  fonts,
  border,
  elevation,
  layout,
} as const;

export type Theme = typeof theme;
