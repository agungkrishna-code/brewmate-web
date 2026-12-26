/** Turns the palettes in `constants/theme.ts` into CSS variables such as `--text-muted`. */

import { Themes, type ThemeMode } from '@/constants/theme';

export function themeCss(): string {
  return (Object.keys(Themes) as ThemeMode[])
    .map((mode) => {
      const { mode: _mode, ...colors } = Themes[mode];
      const rules = Object.entries(colors).map(
        ([name, value]) => `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`
      );
      return `:root[data-theme="${mode}"]{color-scheme:${mode};${rules.join(';')}}`;
    })
    .join('\n');
}

export function installThemeCss(): void {
  const style = document.createElement('style');
  style.textContent = themeCss();
  document.head.append(style);
}

/** Switches the page to a theme and remembers it for the script in `index.html`. */
export function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.background = Themes[mode].bg;
  try {
    localStorage.setItem('brewmate-theme', mode);
  } catch {
    // Blocked storage only costs the hint for the next first paint.
  }
}
