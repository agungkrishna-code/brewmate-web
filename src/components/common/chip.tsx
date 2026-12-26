import type { ReactNode } from 'react';
import { cx } from '@/utils/cx';
import s from './chip.module.css';
import { Icon, type IconName } from './icon';

interface ChipProps {
  label: string;
  onPress: () => void;
  /** Leave out for a chip that acts instead of being chosen. */
  selected?: boolean;
  icon?: IconName;
}

export function Chip({ label, onPress, selected, icon }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPress}
      data-haptic="selection"
      className={cx(s.chip, selected && s.selected)}>
      {icon ? <Icon name={icon} size={15} /> : null}
      {label}
    </button>
  );
}

export function ChipRow({ children, scroll, label }: { children: ReactNode; scroll?: boolean; label?: string }) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cx(s.row, scroll && s.scroll)}>
      {children}
    </div>
  );
}
