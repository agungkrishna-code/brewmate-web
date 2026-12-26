import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '@/utils/cx';
import { Icon } from './icon';
import s from './section.module.css';
import { Text } from './text';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  /** Where the action leads, or what it does. */
  actionTo?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, subtitle, actionLabel, actionTo, onAction }: SectionHeaderProps) {
  const action = actionLabel ? (
    <>
      {actionLabel}
      <Icon name="chevron-right" size={16} />
    </>
  ) : null;

  return (
    <div className={s.header}>
      <div className={s.titles}>
        <Text as="h2" variant="h2">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" className={s.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </div>
      {action && actionTo ? (
        <Link to={actionTo} data-haptic="selection" className={s.action}>
          {action}
        </Link>
      ) : action && onAction ? (
        <button type="button" onClick={onAction} data-haptic="selection" className={s.action}>
          {action}
        </button>
      ) : null}
    </div>
  );
}

/** A heading and what belongs to it. */
export function Section({ children, ...header }: SectionHeaderProps & { children: ReactNode }) {
  return (
    <section>
      <SectionHeader {...header} />
      {children}
    </section>
  );
}

/** Fields and other blocks below each other. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className={s.stack}>{children}</div>;
}

/** Cards side by side, as many as fit. */
export function Grid({ children }: { children: ReactNode }) {
  return <div className={s.grid}>{children}</div>;
}

/** Two fields next to each other. */
export function Columns({ children }: { children: ReactNode }) {
  return <div className={s.columns}>{children}</div>;
}

/** Plain surface. `rows` draws a line between the children. */
export function Card({ children, rows }: { children: ReactNode; rows?: boolean }) {
  return <div className={cx(s.card, rows && s.rows)}>{children}</div>;
}

/** Surface with `DataRow`s. */
export function DataList({ children }: { children: ReactNode }) {
  return <dl className={cx(s.card, s.rows)}>{children}</dl>;
}

interface DataRowProps {
  label: string;
  value: ReactNode;
  /** Renders the value with more weight. */
  emphasis?: boolean;
}

/** One line of a `DataList`. */
export function DataRow({ label, value, emphasis }: DataRowProps) {
  return (
    <div className={s.data}>
      <Text as="dt" variant="small" tone="muted">
        {label}
      </Text>
      <Text as="dd" variant={emphasis ? 'bodyStrong' : 'small'} tabular>
        {value}
      </Text>
    </div>
  );
}

export function Badge({ label }: { label: string }) {
  return <span className={s.badge}>{label}</span>;
}
