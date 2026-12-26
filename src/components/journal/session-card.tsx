import { Link } from 'react-router';
import { useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import type { BrewSessionDetail } from '@/types';
import { formatDate, formatDuration, formatRating, formatRatio, formatWeight } from '@/utils/formatting';
import { Icon } from '../common/icon';
import { LabelTile } from '../common/label-card';
import { Text } from '../common/text';
import s from './session-card.module.css';

export function SessionCard({ session }: { session: BrewSessionDetail }) {
  const label = useLabel(session.labelColor);
  const { lang, t } = useTranslation();
  const title = session.beanNameSnapshot ?? session.recipeNameSnapshot ?? t.journal.defaultSessionTitle;
  const recipe = session.recipeNameSnapshot !== title ? session.recipeNameSnapshot : null;
  const extra = [session.grinderNameSnapshot, session.notes].filter(Boolean).join(' · ');

  return (
    <Link to={`/journal/${session.id}`} data-haptic="selection" className={s.card}>
      <LabelTile label={label} large>
        {session.averageRating != null ? (
          <>
            <Text as="span" variant="metric">
              {formatRating(session.averageRating)}
            </Text>
            <Icon name="star" size={12} filled />
          </>
        ) : (
          <Icon name="coffee" size={22} />
        )}
      </LabelTile>
      <div className={s.body}>
        <Text as="h3" variant="h3" lines={1}>
          {title}
        </Text>
        <Text variant="caption" tone="muted" lines={1}>
          {[formatDate(session.brewedAt, lang), recipe].filter(Boolean).join(' · ')}
        </Text>
        <Text variant="metricSmall">
          {[
            formatWeight(session.coffeeDoseG, true),
            formatRatio(session.ratio),
            formatDuration(session.totalTimeS),
            session.grindSetting != null ? `${t.common.grind} ${session.grindSetting}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {extra ? (
          <Text variant="caption" tone="muted" lines={1}>
            {extra}
          </Text>
        ) : null}
      </div>
    </Link>
  );
}
