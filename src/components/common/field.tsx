import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from '@/hooks/use-language';
import { parseNumber } from '@/utils/calculations';
import { cx } from '@/utils/cx';
import s from './field.module.css';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
}

/** What an input needs to point at its own label and message. */
interface FieldIds {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: FieldProps & { children: (ids: FieldIds) => ReactNode }) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className={s.field}>
      <label htmlFor={id}>
        <Text as="span" variant="fieldLabel" tone="muted">
          {label}
          {required ? ' *' : null}
        </Text>
      </label>
      {children({
        id,
        'aria-describedby': message ? `${id}-message` : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {message ? (
        <Text id={`${id}-message`} variant="caption" tone={error ? 'danger' : 'faint'}>
          {message}
        </Text>
      ) : null}
    </div>
  );
}

interface TextFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
  type?: 'text' | 'search' | 'date';
  icon?: IconName;
}

export function TextField({
  value,
  onChange,
  placeholder,
  multiline,
  maxLength,
  type = 'text',
  icon,
  ...field
}: TextFieldProps) {
  return (
    <Field {...field}>
      {(ids) => (
        <div className={s.shell} data-invalid={ids['aria-invalid']}>
          {icon ? <Icon name={icon} size={17} /> : null}
          {multiline ? (
            <textarea
              {...ids}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={placeholder}
              maxLength={maxLength}
              rows={3}
              className={s.input}
            />
          ) : (
            <input
              {...ids}
              type={type}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={placeholder}
              // Browsers ignore it on dates and warn about it.
              maxLength={type === 'date' ? undefined : maxLength}
              required={field.required}
              autoComplete="off"
              className={s.input}
            />
          )}
        </div>
      )}
    </Field>
  );
}

interface NumberFieldProps extends FieldProps {
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  allowEmpty?: boolean;
  /** Adds − and + buttons. The arrow keys work either way. */
  stepper?: boolean;
  step?: number;
  min?: number;
  max?: number;
  /** Reports a typed value once it is complete, for values that rewrite others as they change. */
  lazy?: boolean;
}

function formatNumeric(value: number | null, decimals: number): string {
  if (value == null || !Number.isFinite(value)) return '';
  const rounded = roundDecimals(value, decimals);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(decimals);
}

function roundDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function NumberField({
  value,
  onChange,
  placeholder,
  suffix,
  prefix,
  decimals = 1,
  allowEmpty = false,
  stepper = false,
  step = 1,
  min = 0,
  max = 9999,
  lazy = false,
  ...field
}: NumberFieldProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(() => formatNumeric(value, decimals));
  const focusedRef = useRef(false);

  // Follows the value from outside, but never rewrites what is being typed.
  useEffect(() => {
    if (!focusedRef.current) setText(formatNumeric(value, decimals));
  }, [value, decimals]);

  const commit = (next: number) => {
    const bounded = roundDecimals(Math.min(max, Math.max(min, next)), decimals);
    onChange(bounded);
    setText(formatNumeric(bounded, decimals));
  };

  const handleChange = (raw: string) => {
    setText(raw);
    if (lazy) return;
    if (!raw.trim()) {
      if (allowEmpty) onChange(null);
      return;
    }
    const parsed = parseNumber(raw.trim());
    if (parsed != null) onChange(parsed);
  };

  const complete = () => {
    const parsed = parseNumber(text);
    // An untouched field may show a rounded value; leave the real one alone.
    if (text === formatNumeric(value, decimals)) return;
    if (parsed != null) commit(parsed);
    else if (allowEmpty) {
      setText('');
      onChange(null);
    } else setText(formatNumeric(value, decimals));
  };

  const nudge = (direction: 1 | -1) => commit((value ?? min) + direction * step);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') complete();
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    nudge(event.key === 'ArrowUp' ? 1 : -1);
  };

  // Out of the tab order: the arrow keys do the same inside the field.
  const stepButton = (direction: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={direction === 1 ? t.common.increase(field.label) : t.common.decrease(field.label)}
      onClick={() => nudge(direction)}
      data-haptic="tick"
      className={s.step}>
      <Icon name={direction === 1 ? 'plus' : 'minus'} size={16} />
    </button>
  );

  return (
    <Field {...field}>
      {(ids) => (
        <div className={cx(s.shell, s.number)} data-invalid={ids['aria-invalid']}>
          {stepper ? stepButton(-1) : null}
          <div className={cx(s.value, stepper && s.stepped)}>
            {prefix ? (
              <Text as="span" variant="small" tone="faint">
                {prefix}
              </Text>
            ) : null}
            <input
              {...ids}
              type="text"
              inputMode={decimals > 0 ? 'decimal' : 'numeric'}
              value={text}
              onChange={(event) => handleChange(event.target.value)}
              onFocus={() => {
                focusedRef.current = true;
              }}
              onBlur={() => {
                focusedRef.current = false;
                complete();
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder ?? ' '}
              autoComplete="off"
              className={s.input}
              style={{ '--chars': Math.max(2, text.length) } as CSSProperties}
            />
            {suffix ? (
              <Text as="span" variant="small" tone="faint">
                {suffix}
              </Text>
            ) : null}
          </div>
          {stepper ? stepButton(1) : null}
        </div>
      )}
    </Field>
  );
}

interface SelectFieldProps extends FieldProps {
  value: string;
  icon?: IconName;
  disabled?: boolean;
  onPress: () => void;
}

/** Shows a choice and opens the sheet that changes it. */
export function SelectField({ value, icon, disabled, onPress, ...field }: SelectFieldProps) {
  return (
    <Field {...field}>
      {({ 'aria-invalid': _invalid, ...ids }) => (
        <button
          {...ids}
          type="button"
          aria-label={`${field.label}: ${value}`}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={onPress}
          data-haptic="light"
          className={cx(s.shell, s.select)}>
          {icon ? <Icon name={icon} size={17} /> : null}
          <Text as="span" lines={1}>
            {value}
          </Text>
          <Icon name="chevron-down" size={16} />
        </button>
      )}
    </Field>
  );
}

interface SwitchRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  icon?: IconName;
}

export function SwitchRow({ label, description, value, onChange, icon }: SwitchRowProps) {
  const id = useId();
  return (
    <label className={s.switch}>
      {icon ? (
        <span className={s.switchIcon}>
          <Icon name={icon} />
        </span>
      ) : null}
      <span className={s.switchText}>
        <Text as="span" variant="bodyStrong" id={id} style={{ display: 'block' }}>
          {label}
        </Text>
        {description ? (
          <Text as="span" variant="caption" tone="muted" id={`${id}-desc`}>
            {description}
          </Text>
        ) : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        aria-labelledby={id}
        aria-describedby={description ? `${id}-desc` : undefined}
        data-haptic="light"
        className={s.toggle}
      />
    </label>
  );
}
