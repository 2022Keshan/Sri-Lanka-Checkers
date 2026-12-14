/**
 * Design tokens for Sri Lanka Checkers (M4.1, refined in M4.1-R2).
 *
 * This file is the single source of visual truth. Components must read colours,
 * spacing, radii, type and piece styling from here; no component may hard-code a
 * colour or spacing literal.
 *
 * M4.1-R2 replaces the flat palette with a traditional handcrafted board-game
 * direction: deep green felt, maple and teak squares, a walnut frame with a
 * restrained gold inlay, and polished wooden pieces. The textures are drawn
 * procedurally with native Views, so no image files or licences are involved.
 */

import { Platform } from 'react-native';

/**
 * Semantic colours for surfaces, text and accents.
 * Keys kept from M1 so existing screens continue to compile unchanged.
 */
export const colors = {
  background: '#176B3A',
  backgroundDeep: '#0B4228',
  surface: '#3A2717',
  surfaceRaised: '#4A3320',
  border: '#6E4E2E',
  text: '#FFFFF0',
  textMuted: '#FFF1D3',
  accent: '#FFD166',
  accentMuted: '#6B5327',
  danger: '#FFD5BB',
  success: '#D9FFB7',
  /** Dimmed backdrop behind confirmation dialogs. */
  scrim: 'rgba(6, 21, 13, 0.78)',
} as const;

/**
 * Wood tones shared by the board frame, panels, buttons and pieces.
 * Maple is the pale square and ivory material; teak is the playable square;
 * walnut carries frames and chrome.
 */
export const wood = {
  walnut: '#3A2415',
  walnutDeep: '#211207',
  walnutLight: '#5A3B22',
  teak: '#7C4F2B',
  teakLight: '#9A6738',
  maple: '#FFE6AD',
  mapleLight: '#F5E6C6',
  /** Warm grain lines drawn over lighter surfaces. */
  grainLight: 'rgba(255, 231, 186, 0.16)',
  /** Dark grain lines drawn over teak and walnut. */
  grainDark: 'rgba(38, 20, 7, 0.20)',
  /** Thin gold inlay used on frames and buttons. */
  inlay: 'rgba(216, 178, 106, 0.62)',
  inlaySoft: 'rgba(216, 178, 106, 0.28)',
} as const;

/** Board-specific colours: maple light squares, teak playable squares. */
export const board = {
  frame: '#D99A42',
  frameEdge: wood.walnutDeep,
  frameLight: wood.teakLight,
  frameInlay: wood.inlay,
  dark: '#BF783D',
  darkAlt: '#7E5029',
  light: '#FFE6AD',
  lightAlt: '#E1C99A',
  grainLight: wood.grainLight,
  grainDark: wood.grainDark,
  bevelLight: 'rgba(255, 236, 198, 0.24)',
  bevelDark: 'rgba(40, 21, 8, 0.30)',
  line: 'rgba(43, 23, 10, 0.30)',
  highlight: 'rgba(216, 178, 106, 0.30)',
  lastMove: 'rgba(255, 235, 115, 0.48)',
  selection: '#FFCC00',
  capture: '#FF8C32',
  destinationDot: '#A3E635',
  shadow: 'rgba(0, 0, 0, 0.45)',
  /** Total frame thickness around the grid per side, in logical pixels. */
  frameInset: 4,
} as const;

/** Piece body, rim and detail colours for both sides. */
export const piece = {
  ivoryBody: '#FFF5DB',
  ivoryRim: '#C8A97B',
  ivoryHighlight: '#FFFFFF',
  ivoryShadow: '#A8895C',
  ivoryRing: '#8E6E45',
  ebonyBody: '#43251A',
  ebonyRim: '#804B2F',
  ebonyHighlight: '#D79459',
  ebonyShadow: '#0B0704',
  ebonyRing: '#6B4C33',
  crown: '#FFD166',
  crownShade: '#623408',
} as const;

/** Felt environment behind the board. */
export const felt = {
  base: colors.background,
  deep: colors.backgroundDeep,
  light: '#123322',
  sheen: 'rgba(216, 178, 106, 0.05)',
  textureDark: 'rgba(0, 0, 0, 0.16)',
  textureLight: 'rgba(255, 255, 255, 0.025)',
} as const;

/** Tactile control styling. */
export const control = {
  primary: '#22C55E',
  amber: '#F59E0B',
  face: '#4A3320',
  faceLight: '#5C4128',
  edge: '#2A1A0D',
  disabledFace: '#332519',
  disabledEdge: '#4A3A2A',
  glyph: colors.accent,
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

/** Layered shadows. Warm and deep, as if lit from the room above. */
export const elevation = {
  panel: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  board: {
    shadowColor: '#000000',
    shadowOpacity: 0.55,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 9,
  },
  piece: {
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  gold: {
    shadowColor: colors.accent,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
} as const;

/** Layout constants that are about composition rather than spacing. */
export const layout = {
  /** The board never grows wider than this on tablets. */
  boardMaxWidth: 560,
  /** Fraction of the cell a piece occupies, leaving a visible square margin. */
  pieceScale: 0.86,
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
  wood,
  board,
  piece,
  felt,
  control,
  spacing,
  radius,
  typography,
  fonts,
  border,
  elevation,
  layout,
} as const;

export type Theme = typeof theme;
