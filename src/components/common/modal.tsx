import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cx } from '@/utils/cx';
import s from './sheet.module.css';

interface ModalProps {
  /** Id of the element that names the dialog. */
  labelledBy: string;
  describedBy?: string;
  onClose: () => void;
  small?: boolean;
  children: ReactNode;
}

/**
 * Native `<dialog>`: from the bottom on a phone, centred on wider screens. The
 * browser keeps focus inside and returns it to the opener afterwards.
 */
export function Modal({ labelledBy, describedBy, onClose, small, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // The browser would pick the first button, which may be the destructive one.
    dialog?.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => {
        // Closing is up to the owner, which removes the component.
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // The browser may close it regardless, after Escape is pressed twice.
        if (!event.currentTarget.open) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cx(s.modal, small && s.small)}>
      {children}
    </dialog>
  );
}
