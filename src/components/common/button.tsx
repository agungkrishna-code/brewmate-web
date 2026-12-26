import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import type { HapticLevel } from '@/utils/haptics';
import { cx } from '@/utils/cx';
import s from './button.module.css';
import { Icon, type IconName } from './icon';

/** `onLabel` and `onLabelQuiet` belong on a surface with label colours (`labelVars`). */
export type ButtonVariant = 'accent' | 'secondary' | 'ghost' | 'danger' | 'onLabel' | 'onLabelQuiet';

interface ButtonLook {
  label: string;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  icon?: IconName;
  fullWidth?: boolean;
  className?: string;
  /** `none` when the handler gives its own success or error pulse. */
  haptic?: HapticLevel | 'none';
}

interface ButtonProps
  extends ButtonLook,
    Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled' | 'type' | 'aria-label'> {
  onPress?: () => void;
  loading?: boolean;
  /** Takes the focus when its dialog opens. */
  initialFocus?: boolean;
}

const lookClass = ({ variant = 'accent', size, fullWidth, className }: ButtonLook) =>
  cx(s.button, s[variant], size === 'lg' && s.lg, fullWidth && s.full, className);

export function Button({ onPress, loading, disabled, initialFocus, type = 'button', ...look }: ButtonProps) {
  const { label, icon, size, haptic = 'medium' } = look;
  return (
    <button
      type={type}
      aria-label={look['aria-label']}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={onPress}
      data-haptic={haptic}
      data-initial-focus={initialFocus || undefined}
      className={lookClass(look)}>
      {loading ? (
        <Spinner />
      ) : icon ? (
        <Icon name={icon} size={size === 'lg' ? 19 : 16} />
      ) : null}
      {label}
    </button>
  );
}

export function ButtonLink({ to, replace, state, ...look }: ButtonLook & Pick<LinkProps, 'to' | 'replace' | 'state'>) {
  const { label, icon, size, haptic = 'medium' } = look;
  return (
    <Link to={to} replace={replace} state={state} data-haptic={haptic} className={lookClass(look)}>
      {icon ? <Icon name={icon} size={size === 'lg' ? 19 : 16} /> : null}
      {label}
    </Link>
  );
}

interface IconLook {
  icon: IconName;
  /** Read out by screen readers and shown as a tooltip. */
  label: string;
  variant?: 'surface' | 'accent' | 'plain' | 'label';
}

const ICON_CLASS = {
  surface: s.iconSurface,
  accent: s.iconAccent,
  plain: s.iconPlain,
  label: s.iconLabel,
};

interface IconButtonProps extends IconLook {
  onPress: () => void;
  /** Turns the button into a toggle; the icon is filled, and pops, when it is on. */
  pressed?: boolean;
  haptic?: HapticLevel | 'none';
}

export function IconButton({ icon, label, variant = 'surface', onPress, pressed, haptic = 'light' }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onPress}
      data-haptic={haptic}
      className={cx(s.icon, ICON_CLASS[variant])}>
      <span className={cx(pressed && s.popped)}>
        <Icon name={icon} size={20} strokeWidth={2} filled={pressed} />
      </span>
    </button>
  );
}

export function IconLink({ icon, label, variant = 'surface', to }: IconLook & Pick<LinkProps, 'to'>) {
  return (
    <Link to={to} aria-label={label} title={label} data-haptic="light" className={cx(s.icon, ICON_CLASS[variant])}>
      <Icon name={icon} size={20} strokeWidth={2} />
    </Link>
  );
}

interface SegmentedControlProps<T extends string> {
  /** Names the group for screen readers. */
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className={s.segments}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          data-haptic="selection"
          className={s.segment}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Spinner(): ReactNode {
  return <span aria-hidden className={s.spinner} />;
}
