import { getRatingCategories } from '@/constants/defaults';
import { useTranslation } from '@/hooks/use-language';
import type { BrewRatings } from '@/types';
import { StarRating } from '../common/rating';
import { Text } from '../common/text';
import s from './rating-fields.module.css';

interface RatingFieldsProps {
  ratings: BrewRatings;
  onChange: (ratings: BrewRatings) => void;
  /** Explains each category under its name. */
  hints?: boolean;
}

export function RatingFields({ ratings, onChange, hints }: RatingFieldsProps) {
  const { lang } = useTranslation();
  return (
    <div className={s.rows}>
      {getRatingCategories(lang).map((category) => (
        <div key={category.key} className={s.row}>
          <div className={s.text}>
            <Text variant={hints ? 'bodyStrong' : 'small'}>{category.label}</Text>
            {hints ? (
              <Text variant="caption" tone="faint">
                {category.hint}
              </Text>
            ) : null}
          </div>
          <StarRating
            label={category.label}
            value={ratings[category.key]}
            onChange={(value) => onChange({ ...ratings, [category.key]: value })}
          />
        </div>
      ))}
    </div>
  );
}
