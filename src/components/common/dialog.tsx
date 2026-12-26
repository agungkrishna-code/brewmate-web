import { useId } from 'react';
import { useLabel, type LabelTone } from '@/hooks/use-label';
import { Button } from './button';
import { Icon, type IconName } from './icon';
import { LabelTile } from './label-card';
import { Modal } from './modal';
import s from './sheet.module.css';
import { Text } from './text';

export type DialogTone = 'danger' | 'error' | 'success' | 'info';

export interface DialogContent {
  title: string;
  message: string;
  tone: DialogTone;
  icon?: IconName;
  /** Label colour of the recipe, coffee or brew the dialog is about. */
  labelColor?: number | null;
  /** Left out when there is nothing to decide, only something to read. */
  confirmLabel?: string;
  cancelLabel: string;
}

interface DialogProps extends DialogContent {
  onConfirm: () => void;
  onCancel: () => void;
}

const TONE_ICONS: Record<DialogTone, IconName> = {
  danger: 'trash',
  error: 'alert-circle',
  success: 'check-circle',
  info: 'info',
};

const TONE_COLORS: Record<DialogTone, Pick<LabelTone, 'bg' | 'text'>> = {
  danger: { bg: 'var(--danger-soft)', text: 'var(--danger)' },
  error: { bg: 'var(--danger-soft)', text: 'var(--danger)' },
  success: { bg: 'var(--accent-soft)', text: 'var(--success)' },
  info: { bg: 'var(--accent-soft)', text: 'var(--text)' },
};

/** The app's own dialog. Pages open it through `useDialog()`. */
export function Dialog({
  title,
  message,
  tone,
  icon = TONE_ICONS[tone],
  labelColor,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: DialogProps) {
  const id = useId();
  const label = useLabel(labelColor);
  const tile = labelColor == null ? { ...label, ...TONE_COLORS[tone] } : label;

  return (
    <Modal small labelledBy={id} describedBy={`${id}-message`} onClose={onCancel}>
      <div className={s.panel}>
        <div className={s.dialog}>
          <div className={s.dialogTile}>
            <LabelTile label={tile}>
              <Icon name={icon} size={22} />
            </LabelTile>
          </div>
          <Text as="h2" variant="h2" id={id}>
            {title}
          </Text>
          <Text tone="muted" id={`${id}-message`}>
            {message}
          </Text>
        </div>
        <div className={s.dialogActions}>
          {confirmLabel ? (
            // The provider pulses once the choice is made.
            <Button label={confirmLabel} variant="danger" size="lg" fullWidth onPress={onConfirm} haptic="none" />
          ) : null}
          <Button
            label={cancelLabel}
            variant={confirmLabel ? 'secondary' : 'accent'}
            size="lg"
            fullWidth
            onPress={onCancel}
            initialFocus
            haptic="light"
          />
        </div>
      </div>
    </Modal>
  );
}
