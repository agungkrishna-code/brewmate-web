import { useId, type CSSProperties } from 'react';
import { LABEL_COLORS } from '@/constants/label-colors';
import { useTranslation } from '@/hooks/use-language';
import { Icon } from './icon';
import s from './label-color-picker.module.css';
import { Text } from './text';

interface LabelColorPickerProps {
  value: number | null;
  onChange: (index: number) => void;
}

export function LabelColorPicker({ value, onChange }: LabelColorPickerProps) {
  const { t } = useTranslation();
  const name = useId();
  const selected = value != null ? LABEL_COLORS[value] : undefined;

  return (
    <fieldset className={s.picker}>
      <legend className={s.legend}>
        <Text as="span" variant="fieldLabel" tone="muted">
          {t.labelColor.label}
        </Text>
      </legend>
      <div className={s.row}>
        {LABEL_COLORS.map((color, index) => (
          <label
            key={color.key}
            title={t.labelColor.names[color.key]}
            className={s.swatch}
            style={{ '--swatch': color.bg, '--check': color.text } as CSSProperties}>
            <input
              type="radio"
              name={name}
              checked={index === value}
              onChange={() => onChange(index)}
              aria-label={t.labelColor.names[color.key]}
              data-haptic="selection"
            />
            <Icon name="check" strokeWidth={2.6} />
          </label>
        ))}
      </div>
      <Text variant="caption" tone="faint">
        {selected ? t.labelColor.names[selected.key] : t.labelColor.automatic}
      </Text>
    </fieldset>
  );
}
