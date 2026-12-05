/**
 * Design tokens. No component may hard-code a colour or spacing value.
 * Board and piece styling will be added in M4, not here.
 */
export const colors = {
  background: '#0B0F14',
  surface: '#151B23',
  surfaceRaised: '#1D2530',
  border: '#2A3441',
  text: '#F2F5F8',
  textMuted: '#8A97A6',
  accent: '#D4A017',
  accentMuted: '#6B5310',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  md: 12,
  pill: 999,
} as const;

export const typography = {
  title: 34,
  subtitle: 15,
  body: 15,
  caption: 12,
} as const;
