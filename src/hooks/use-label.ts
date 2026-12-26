/** Resolves a stored label colour for the current theme. */

import { useMemo, type CSSProperties } from 'react';
import { labelColorAt, type LabelColor } from '@/constants/label-colors';
import { useTheme } from './use-theme';

export type LabelTone = Omit<LabelColor, 'key'>;

/** Hands a label's colours to everything inside an element, as `--label-*` variables. */
export function labelVars(label: LabelTone): CSSProperties {
  return {
    '--label-bg': label.bg,
    '--label-text': label.text,
    '--label-muted': label.muted,
    '--label-profile': label.profile,
    '--label-line': label.line,
  } as CSSProperties;
}

/** Falls back to a neutral label when the recipe or coffee is gone. */
export function useLabel(index: number | null | undefined): LabelTone {
  const theme = useTheme();
  return useMemo(
    () =>
      labelColorAt(index) ?? {
        bg: theme.accentSoft,
        text: theme.text,
        muted: theme.textMuted,
        profile: theme.textMuted,
        line: theme.border,
        isDark: theme.mode === 'dark',
      },
    [index, theme]
  );
}
