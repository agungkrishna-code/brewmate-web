import { useId, type ReactNode } from 'react';
import { useTranslation } from '@/hooks/use-language';
import { IconButton } from './button';
import { Icon } from './icon';
import { Modal } from './modal';
import s from './sheet.module.css';
import { Text } from './text';

interface SheetProps {
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Action pinned under the scroll area. */
  footer?: ReactNode;
}

/** Mount it to open it. */
export function Sheet({ onClose, title, subtitle, children, footer }: SheetProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <Modal labelledBy={id} onClose={onClose}>
      <div className={s.panel}>
        <div className={s.header}>
          <div className={s.titles}>
            <Text as="h2" variant="h2" id={id}>
              {title}
            </Text>
            {subtitle ? (
              <Text variant="small" tone="muted">
                {subtitle}
              </Text>
            ) : null}
          </div>
          <IconButton icon="close" label={t.common.close} variant="plain" onPress={onClose} />
        </div>
        <div className={s.body}>{children}</div>
        {footer ? <div className={s.footer}>{footer}</div> : null}
      </div>
    </Modal>
  );
}

export interface Option<T extends string> {
  label: string;
  value: T;
  detail?: string;
}

interface OptionListProps<T extends string> {
  options: Option<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
}

export function OptionList<T extends string>({ options, selected, onSelect }: OptionListProps<T>) {
  return (
    <div className={s.options}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === selected}
          onClick={() => onSelect(option.value)}
          data-haptic="selection"
          className={s.option}>
          <span className={s.optionText}>
            <Text as="div" variant="bodyStrong">
              {option.label}
            </Text>
            {option.detail ? (
              <Text as="div" variant="caption" tone="muted">
                {option.detail}
              </Text>
            ) : null}
          </span>
          {option.value === selected ? <Icon name="check" /> : null}
        </button>
      ))}
    </div>
  );
}

/** Returns from a picker inside a sheet to the sheet's form. */
export function SheetBack({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onPress} data-haptic="selection" className={s.back}>
      <Icon name="chevron-left" size={16} />
      {t.common.back}
    </button>
  );
}

interface OptionSheetProps<T extends string> extends OptionListProps<T> {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function OptionSheet<T extends string>({ open, title, subtitle, onClose, onSelect, ...list }: OptionSheetProps<T>) {
  if (!open) return null;
  return (
    <Sheet onClose={onClose} title={title} subtitle={subtitle}>
      <OptionList
        {...list}
        onSelect={(value) => {
          onSelect(value);
          onClose();
        }}
      />
    </Sheet>
  );
}
