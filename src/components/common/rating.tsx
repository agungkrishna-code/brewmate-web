import { useTranslation } from '@/hooks/use-language';
import { Icon } from './icon';
import s from './rating.module.css';
import { Text } from './text';

interface StarRatingProps {
  /** What is being rated. */
  label: string;
  value: number | null;
  /** Null when the active star is pressed again. */
  onChange: (value: number | null) => void;
}

export function StarRating({ label, value, onChange }: StarRatingProps) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={`${label}: ${t.common.ratingAccessibility(value)}`} className={s.stars}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value != null && star <= value;
        return (
          <button
            key={star}
            type="button"
            aria-pressed={filled}
            aria-label={t.common.starAccessibility(star)}
            onClick={() => onChange(value === star ? null : star)}
            data-haptic="selection"
            className={s.star}>
            <Icon name="star" size={22} filled={filled} />
          </button>
        );
      })}
    </div>
  );
}

export function RatingBar({ label, value, color }: { label: string; value: number | null; color: string }) {
  return (
    <div className={s.bar}>
      <Text variant="small" className={s.barLabel}>
        {label}
      </Text>
      <div className={s.track}>
        <div className={s.fill} style={{ width: `${((value ?? 0) / 5) * 100}%`, background: color }} />
      </div>
      <Text variant="metricSmall" tone={value == null ? 'faint' : undefined} className={s.barValue}>
        {value ?? '–'}
      </Text>
    </div>
  );
}
