import { Link } from 'react-router';
import { localizeProcessMethod, localizeRoastLevel } from '@/constants/defaults';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import type { CoffeeBeanWithStats } from '@/types';
import { formatDateShort, formatRating, formatRoastDate } from '@/utils/formatting';
import { Icon } from '../common/icon';
import { LabelTile } from '../common/label-card';
import { Text } from '../common/text';
import s from './bean-row.module.css';

export function BeanRow({ bean }: { bean: CoffeeBeanWithStats }) {
  const label = useLabel(bean.labelColor);
  const { lang, t } = useTranslation();
  const origin = bean.origin || [bean.region, bean.country].filter(Boolean).join(', ');
  const brewMeta =
    bean.sessionCount === 0
      ? t.beans.notBrewedYet
      : t.beans.brewMeta(bean.sessionCount, formatDateShort(bean.lastBrewedAt, lang));
  const roastMeta = bean.roastDate
    ? t.beans.roastedPrefix(formatRoastDate(bean.roastDate, lang))
    : null;

  return (
    <Link to={`/beans/${bean.id}`} data-haptic="selection" className={s.row}>
      <LabelTile label={label} large>
        <Text as="span" variant="h1" aria-hidden>
          {bean.name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      </LabelTile>
      <div className={s.body}>
        <Text as="h3" variant="h3" lines={1}>
          {bean.name}
        </Text>
        <Text variant="caption" tone="muted" lines={2}>
          {[origin, localizeProcessMethod(bean.process, lang), localizeRoastLevel(bean.roastLevel, lang)]
            .filter(Boolean)
            .join(' · ') || t.beans.coffeeBagFallback}
        </Text>
        <Text variant="caption" tone="faint" tabular lines={2}>
          {[brewMeta, roastMeta].filter(Boolean).join(' · ')}
        </Text>
      </div>
      <div className={s.trailing}>
        {bean.averageRating != null ? (
          <span className={s.rating}>
            <Icon name="star" size={12} filled />
            <Text as="span" variant="metricSmall">
              {formatRating(bean.averageRating)}
            </Text>
          </span>
        ) : null}
        <Icon name="chevron-right" size={16} />
      </div>
    </Link>
  );
}
