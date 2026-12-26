import type { CSSProperties, HTMLAttributes } from 'react';
import { cx } from '@/utils/cx';
import s from './text.module.css';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'small'
  | 'caption'
  | 'fieldLabel'
  /** Numeric readouts: tabular so digits align and never jitter. */
  | 'metricHero'
  | 'metric'
  | 'metricSmall';

/** `label` and `labelMuted` are for text on a recipe's or coffee's own colour. */
export type TextTone = 'muted' | 'faint' | 'accent' | 'danger' | 'label' | 'labelMuted';

interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'dt' | 'dd';
  variant?: TextVariant;
  tone?: TextTone;
  tabular?: boolean;
  /** Cuts the text off after this many lines. */
  lines?: number;
}

export function Text({
  as: Element = 'p',
  variant = 'body',
  tone,
  tabular,
  lines,
  className,
  style,
  ...rest
}: TextProps) {
  return (
    <Element
      {...rest}
      className={cx(
        s.text,
        s[variant],
        tone && s[tone],
        tabular && s.tabular,
        lines != null && s.clamp,
        className
      )}
      style={lines != null ? ({ ...style, '--lines': lines } as CSSProperties) : style}
    />
  );
}
