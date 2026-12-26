import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { localizeStarterRecipe } from '@/constants/defaults';
import { labelVars, useLabel } from '@/hooks/use-label';
import { useTranslation } from '@/hooks/use-language';
import { buildTimeline } from '@/services/brewing/timeline';
import type { BrewRecipeSummary } from '@/types';
import { cx } from '@/utils/cx';
import { formatDuration, formatRatio, formatWeight } from '@/utils/formatting';
import { PourProfile } from '../brewing/pour-profile';
import { Icon } from '../common/icon';
import { Text } from '../common/text';
import s from './recipe-card.module.css';

interface RecipeCardProps {
  recipe: BrewRecipeSummary;
  /** Narrow card for the pinned recipes on the home page. */
  compact?: boolean;
}

export function RecipeCard({ recipe: stored, compact }: RecipeCardProps) {
  const { lang, t } = useTranslation();
  const recipe = localizeStarterRecipe(stored, lang);
  const label = useLabel(recipe.labelColor);
  const timeline = useMemo(() => buildTimeline(recipe.steps), [recipe.steps]);
  const amounts = `${formatWeight(recipe.coffeeDoseG, true)} · ${formatRatio(recipe.ratio)}`;
  const outcome = `${formatWeight(recipe.totalWaterG, true)} · ${formatDuration(recipe.targetTimeS)}`;
  const credit = recipe.author ?? (recipe.isStarter ? t.recipes.starterBadge : null);

  if (compact) {
    return (
      <Link
        to={`/recipes/${recipe.id}`}
        data-haptic="selection"
        className={cx(s.card, s.compact)}
        style={labelVars(label)}>
        <PourProfile stages={timeline} height={56} />
        <Text as="h3" variant="h3" lines={2} className={s.compactTitle}>
          {recipe.name}
        </Text>
        <Text variant="caption" tone="labelMuted" tabular>
          {amounts}
        </Text>
        <Text variant="caption" tone="labelMuted" tabular>
          {outcome}
        </Text>
      </Link>
    );
  }

  return (
    <Link to={`/recipes/${recipe.id}`} data-haptic="selection" className={s.card} style={labelVars(label)}>
      <div className={s.titleRow}>
        <Text as="h2" variant="h2" lines={2}>
          {recipe.name}
        </Text>
        {recipe.isFavorite ? <Icon name="star" size={16} filled /> : null}
      </div>
      {recipe.description ? (
        <Text variant="small" tone="labelMuted" lines={2}>
          {recipe.description}
        </Text>
      ) : null}
      <div className={s.bottom}>
        <div className={s.facts}>
          <Text variant="metricSmall">{amounts}</Text>
          <Text variant="metricSmall">{outcome}</Text>
          {credit ? (
            <Text variant="caption" tone="labelMuted" lines={1}>
              {credit}
            </Text>
          ) : null}
        </div>
        <PourProfile stages={timeline} height={64} className={s.profile} />
      </div>
    </Link>
  );
}

/** The pinned recipes in one row. */
export function RecipeStrip({ children }: { children: ReactNode }) {
  return <div className={s.strip}>{children}</div>;
}
