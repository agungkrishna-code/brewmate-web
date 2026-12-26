import { Link } from 'react-router';
import { useTranslation } from '@/hooks/use-language';
import { Button, ButtonLink, Spinner, type ButtonVariant } from './button';
import s from './empty-state.module.css';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  /** Where the action leads, or what it does. */
  actionTo?: string;
  onAction?: () => void;
  actionVariant?: ButtonVariant;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  actionVariant = 'secondary',
  compact,
}: EmptyStateProps) {
  if (compact) {
    return (
      <div className={s.compact}>
        <span className={s.icon}>
          <Icon name={icon} size={17} />
        </span>
        <div className={s.grow}>
          <Text variant="bodyStrong">{title}</Text>
          <Text variant="caption" tone="muted">
            {description}
          </Text>
        </div>
        {actionLabel && actionTo ? (
          <Link to={actionTo} data-haptic="light" className={s.action}>
            {actionLabel}
          </Link>
        ) : actionLabel && onAction ? (
          <button type="button" onClick={onAction} data-haptic="light" className={s.action}>
            {actionLabel}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={s.empty}>
      <span className={s.icon}>
        <Icon name={icon} size={20} />
      </span>
      <Text as="h2" variant="h3">
        {title}
      </Text>
      <Text variant="small" tone="muted">
        {description}
      </Text>
      {actionLabel && actionTo ? (
        <ButtonLink label={actionLabel} to={actionTo} variant={actionVariant} />
      ) : actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant={actionVariant} />
      ) : null}
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className={s.loading}>
      <Spinner />
      <Text variant="small" tone="muted">
        {label}
      </Text>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={s.error}>
      <Icon name="alert-circle" />
      <div className={s.grow}>
        <Text variant="bodyStrong">{t.common.errorTitle}</Text>
        <Text variant="caption">{message || t.common.errorFallback}</Text>
      </div>
      <Button label={t.common.retry} variant="secondary" onPress={onRetry} />
    </div>
  );
}

/** What went wrong with a form, above its fields. */
export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div role="alert" className={s.banner}>
      <Text variant="small" tone="danger">
        {message}
      </Text>
    </div>
  );
}
