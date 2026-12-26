/**
 * Brewmate design tokens.
 *
 * Neutral ground and ink controls. Colour belongs to content: every recipe and
 * coffee carries its own label colour (`constants/label-colors.ts`), so buttons,
 * tabs and selection stay ink and never compete with it.
 *
 * `styles/theme-vars.ts` turns the palettes into CSS variables. Type, spacing and
 * radii are plain CSS in `styles/base.css`.
 */

export type ThemeMode = 'light' | 'dark';

/** What the user picked in Settings; `system` follows the device. */
export type ThemePreference = ThemeMode | 'system';

export interface AppTheme {
  mode: ThemeMode;
  /** Page background. */
  bg: string;
  /** Slightly recessed section background. */
  bgSubtle: string;
  /** Primary card / grouped list surface. */
  surface: string;
  /** Elevated surface above another surface. */
  surfaceRaised: string;
  /** Inset wells, inputs, recessed tracks. */
  surfaceSunken: string;
  text: string;
  textMuted: string;
  textFaint: string;
  /** Primary action background (high-contrast monochrome ink). */
  primary: string;
  onPrimary: string;
  primarySoft: string;
  /** Ink for active states, links and primary controls. */
  accent: string;
  accentSoft: string;
  onAccent: string;
  border: string;
  borderStrong: string;
  danger: string;
  dangerSoft: string;
  success: string;
  /** Switch knob. Stays light in both themes so a toggle reads as a physical knob. */
  switchThumb: string;
  shadow: string;
  tabBar: string;
  tabInactive: string;
  overlay: string;
}

export const Themes: Record<ThemeMode, AppTheme> = {
  light: {
    mode: 'light',
    bg: '#F1F3F1',
    bgSubtle: '#E9ECE9',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#E9ECE9',
    text: '#16181A',
    textMuted: '#50565A',
    textFaint: '#5E6468',
    primary: '#16181A',
    onPrimary: '#FFFFFF',
    primarySoft: '#DFE4E0',
    accent: '#16181A',
    accentSoft: '#DFE4E0',
    onAccent: '#FFFFFF',
    border: '#DDE1DD',
    borderStrong: '#7C8387',
    danger: '#B3261E',
    dangerSoft: '#F9E3E1',
    success: '#2F6B3F',
    switchThumb: '#FFFFFF',
    shadow: '#16181A',
    tabBar: '#FFFFFF',
    tabInactive: '#50565A',
    overlay: 'rgba(18, 20, 21, 0.52)',
  },
  dark: {
    mode: 'dark',
    bg: '#121415',
    bgSubtle: '#181B1C',
    surface: '#1B1E1F',
    surfaceRaised: '#262A2B',
    surfaceSunken: '#262A2B',
    text: '#F1F3F1',
    textMuted: '#B3B9BB',
    textFaint: '#959C9F',
    primary: '#F1F3F1',
    onPrimary: '#16181A',
    primarySoft: '#2F3435',
    accent: '#F1F3F1',
    accentSoft: '#2F3435',
    onAccent: '#16181A',
    border: '#2C3132',
    borderStrong: '#737B7E',
    danger: '#F2938A',
    dangerSoft: '#3A1F1D',
    success: '#8CC49A',
    switchThumb: '#FFFFFF',
    shadow: '#000000',
    tabBar: '#1B1E1F',
    tabInactive: '#B3B9BB',
    overlay: 'rgba(0, 0, 0, 0.68)',
  },
};
